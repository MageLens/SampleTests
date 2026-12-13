// Copyright (c)  MageLens

const { prepare, check } = require('./prepare');

// Use the disposable shop's existing administrator when only HTTP is available.
async function prepareBlogViaAdmin (journey, base, send) {
    const admin = { path: '/admin', username: 'application', password: 'ApplicationOnly123456!' };

    async function page (url, fields) {
        const target = new URL(url, base);
        check(target.origin === base.origin, 'Expected a local Admin URL.');
        const headers = fields ? { 'Content-Type': 'application/x-www-form-urlencoded' } : {};
        const response = await send(target, fields ? 'POST' : 'GET', headers,
            fields && new URLSearchParams(fields).toString());
        check(response.status === 200, 'Magento Admin setup request failed.');
        return response.content;
    }

    function formKey (html) {
        const key = html.match(/name="form_key"[^>]*value="([a-zA-Z0-9]+)"/)?.[1];
        check(key, 'Missing Magento Admin form key.');
        return key;
    }

    const login = await page(admin.path);
    const home = await page(admin.path, {
        form_key: formKey(login), 'login[username]': admin.username, 'login[password]': admin.password
    });
    const links = [...home.matchAll(/href="([^"]+)"/g)].map(match => match[1]);
    function link (part) {
        const href = links.find(url => url.includes(part));
        check(href, 'Blog editor could not open ' + part + '.');
        return new URL(href, base);
    }

    const auth = await send(new URL('rest/V1/integration/admin/token', base), 'POST',
        { 'Content-Type': 'application/json' }, JSON.stringify({ username: admin.username, password: admin.password }));
    check(auth.status === 200, 'Could not authenticate with the Blog API.');
    const token = JSON.parse(auth.content);
    check(typeof token === 'string' && token.length, 'Missing Blog API token.');

    // Public REST lists omit disabled records. Use the same URL-key filter as
    // the Blog Admin grid, then check every expected field through REST.
    async function find (entity, fields, api) {
        const url = link('/blog/' + entity + '/index/');
        url.searchParams.set('filter[display_type]', fields.identifier);
        // Magento filters by substring. Check every page for exact matches,
        // including duplicates after the first match.
        const ids = [];
        let pages = 1;
        for (let number = 1; number <= pages; number++) {
            url.searchParams.set('page', number);
            const html = await page(url);
            check(html.includes('data-column="display_type"'), 'Missing Blog ' + entity + ' grid.');
            const current = html.match(/<input[^>]*id="[^"]+_page-current"[^>]*value="(\d+)"/)?.[1];
            const last = html.match(/<label[^>]*for="[^"]+_page-current"[^>]*>[^<]*<span>(\d+)<\/span>/)?.[1];
            if (number === 1) pages = Number(last);
            check(Number(current) === number && pages >= number && Number(last) === pages,
                'Could not verify Blog ' + entity + ' grid page ' + number + '.');
            for (const [row] of html.matchAll(/<tr data-role="row"[^>]*>[\s\S]*?<\/tr>/g)) {
                const key = row.match(/<td data-column="display_type"[^>]*>\s*([^<]+)<\/td>/)?.[1].trim();
                if (key?.toLowerCase() !== fields.identifier) continue;
                const id = row.match(/<td data-column="id"[^>]*>\s*(\d+)\s*<\/td>/)?.[1];
                check(id, 'Missing ID for ' + key + '.');
                ids.push(Number(id));
            }
        }
        check(ids.length <= 1, 'Multiple records use Blog URL key ' + fields.identifier + '.');
        if (!ids.length) return undefined;
        const record = await api(entity + '/' + ids[0]);
        for (const [name, value] of Object.entries(fields)) {
            const actual = record[name];
            const matches = Array.isArray(value)
                ? Array.isArray(actual) && actual.map(Number).join() === value.join()
                : String(actual) === String(value);
            check(matches, 'Existing record differs from Blog fixture ' + fields.identifier + ' (' + name + ').');
        }
        return ids[0];
    }

    function setting (html, key) {
        const control = html.split('id="' + key.replaceAll('/', '_') + '"')[1];
        return control?.split('>')[0].match(/\bvalue="([^"]*)"/)?.[1] ??
            control?.split('</select>')[0].match(/<option value="([^"]+)"[^>]*selected=/)?.[1];
    }

    async function saveSidebar (settings) {
        if (!Object.keys(settings).length) return;
        const url = link('/system_config/edit/section/mfblog/');
        const html = await page(url);
        const changes = Object.entries(settings).filter(([key, value]) => setting(html, key) !== value);
        if (!changes.length) return;
        const action = html.match(/<form[^>]*action="([^"]+\/system_config\/save\/[^"]+)"/)?.[1];
        check(action, 'Missing Blog configuration form.');
        const fields = { form_key: formKey(html) };
        for (const [key, value] of changes) {
            const [, , widget, field] = key.split('/');
            fields['groups[sidebar][groups][' + widget + '][fields][' + field + '][value]'] = value;
        }
        const saved = await page(action, fields);
        for (const [key, value] of Object.entries(settings)) {
            check(setting(saved, key) === value, 'Could not prepare ' + key + '.');
        }
    }

    return prepare(journey, {
        base, send, token: () => token, find, editor: () => admin,
        async configure (settings) {
            await saveSidebar(settings);
            return { route: 'blog', trimSlash: '1', storeId: 1 };
        }
    });
}

module.exports = { prepareBlogViaAdmin };
