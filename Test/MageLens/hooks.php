<?php
/* Copyright (c)  MageLens */

declare(strict_types=1);

use Magefan\Blog\Model\Category;
use Magefan\Blog\Model\Post;
use Magefan\Blog\Model\Url;
use Magento\Framework\App\Bootstrap;
use Magento\Framework\App\Cache\TypeListInterface;
use Magento\Framework\App\State;
use Magento\Framework\ObjectManagerInterface;
use Magento\Store\Model\StoreManagerInterface;

require '/var/www/html/app/bootstrap.php';

function fixturePost(ObjectManagerInterface $objects, string $key, string $title, array $fields): Post
{
    return $objects->create(Post::class)->setData($fields + [
        'identifier' => $key,
        'title' => $title,
        'store_ids' => [0],
        'is_active' => 1,
    ]);
}

function cleanupBlog(ObjectManagerInterface $objects, string $statePath): void
{
    if (!is_file($statePath)) {
        return;
    }
    $key = trim(file_get_contents($statePath));
    if (!preg_match('/\Amagelens-[0-9a-f]{24}\z/', $key)) {
        throw new RuntimeException('Invalid Magefan Blog fixture state');
    }
    foreach (['article', 'unrelated', 'draft'] as $suffix) {
        $post = $objects->create(Post::class)->load("$key-$suffix", 'identifier');
        if ($post->getId()) {
            $post->delete();
        }
    }
    foreach ([$key, "$key-private"] as $identifier) {
        $category = $objects->create(Category::class)->load($identifier, 'identifier');
        if ($category->getId()) {
            $category->delete();
        }
    }
    $objects->get(TypeListInterface::class)->cleanType('full_page');
    unlink($statePath);
}

function routePath(string $url): string
{
    $path = parse_url($url, PHP_URL_PATH);
    if (!is_string($path) || !str_starts_with($path, '/') || str_starts_with($path, '//')) {
        throw new RuntimeException('Expected an application-relative Magefan Blog path');
    }
    return $path;
}

$action = $argv[1] ?? '';
if (!in_array($action, ['before', 'prepare', 'cleanup'], true)) {
    throw new RuntimeException('Expected before, prepare or cleanup');
}
$objects = Bootstrap::create(BP, $_SERVER)->getObjectManager();
$objects->get(State::class)->setAreaCode('adminhtml');
$stores = $objects->get(StoreManagerInterface::class);
$stores->setCurrentStore($stores->getDefaultStoreView());
$statePath = BP . '/var/magelens-sample-blog';
cleanupBlog($objects, $statePath);
if ($action !== 'prepare') {
    exit;
}

$key = 'magelens-' . bin2hex(random_bytes(12));
if (file_put_contents($statePath, $key) === false) {
    throw new RuntimeException('Could not record fixture ownership before creating Blog content');
}
$categoryTitle = "Trail guides $key";
$category = $objects->create(Category::class)->setData([
    'identifier' => $key,
    'title' => $categoryTitle,
    'store_ids' => [0],
    'is_active' => 1,
    'include_in_sidebar_tree' => '1',
])->save();

$privateCategory = $objects->create(Category::class)->setData([
    'identifier' => "$key-private",
    'title' => "Editorial planning $key",
    'store_ids' => [0],
    'is_active' => 0,
])->save();

$articleTitle = "How to plan a day hike $key";
$body = 'Check the route and pack water before leaving home.';
$published = fixturePost($objects, "$key-article", $articleTitle, [
    'categories' => [$category->getId()],
    'content' => "<p>$body</p>",
])->save();
$unrelatedTitle = "How to store a bicycle $key";
fixturePost($objects, "$key-unrelated", $unrelatedTitle, ['content' => '<p>Keep it dry.</p>'])->save();
$draftTitle = "Unreleased trail guide $key";
$draft = fixturePost($objects, "$key-draft", $draftTitle, [
    'categories' => [$category->getId()],
    'is_active' => 0,
    'content' => '<p>This draft is private.</p>',
])->save();

$objects->get(TypeListInterface::class)->cleanType('full_page');
$path = routePath($objects->get(Url::class)->getBaseUrl());
$storePath = rtrim(routePath($stores->getStore()->getBaseUrl()), '/');
$draftPath = $storePath . '/blog/post/view/id/' . $draft->getId();
$privateCategoryPath = $storePath . '/blog/category/view/id/' . $privateCategory->getId();
echo json_encode([
    'path' => $path,
    'category' => ['title' => $categoryTitle],
    'published' => ['title' => $articleTitle, 'body' => $body],
    'unrelated' => ['title' => $unrelatedTitle],
    'draft' => ['title' => $draftTitle, 'path' => $draftPath],
    'privateCategory' => ['path' => $privateCategoryPath],
    'warmupPaths' => [$path, routePath($category->getCategoryUrl()), routePath($published->getPostUrl())],
], JSON_THROW_ON_ERROR), "\n";
