<?php
/* Copyright (c)  MageLens */

declare(strict_types=1);

use Magefan\Blog\Api\CategoryManagementInterface;
use Magefan\Blog\Api\PostManagementInterface;
use Magefan\Blog\Model\Url;
use Magento\Framework\App\Bootstrap;
use Magento\Framework\App\Cache\TypeListInterface;
use Magento\Framework\App\DeploymentConfig;
use Magento\Framework\App\ResourceConnection;
use Magento\Framework\App\State;
use Magento\Store\Model\StoreManagerInterface;

function routePath(string $url): string
{
    $path = parse_url($url, PHP_URL_PATH);
    if (!is_string($path) || !str_starts_with($path, '/') || str_starts_with($path, '//')) {
        throw new RuntimeException('Expected an application-relative Magefan Blog path');
    }
    return $path;
}

switch ($argv[1] ?? '') {
    case 'before':
    case 'cleanup':
        exit;
    case 'prepare':
        break;
    default:
        throw new RuntimeException('Expected before, prepare or cleanup');
}

require '/var/www/html/app/bootstrap.php';
require __DIR__ . '/blog-fixtures.php';

$objects = Bootstrap::create(BP, $_SERVER)->getObjectManager();
if ($objects->get(DeploymentConfig::class)->get('db/connection/default/host') !== 'db') {
    throw new RuntimeException('MageLens sample fixtures require the local db service.');
}
$objects->get(State::class)->setAreaCode('adminhtml');
$stores = $objects->get(StoreManagerInterface::class);
$store = $stores->getDefaultStoreView();
$stores->setCurrentStore($store);

$fixtures = new BlogFixtures($objects->get(ResourceConnection::class));
$categories = $objects->get(CategoryManagementInterface::class);
$posts = $objects->get(PostManagementInterface::class);
$categoryTitle = 'Trail guides (MageLens demo)';
$categoryId = $fixtures->findOrCreate($categories, 'category', [
    'identifier' => 'magelens-demo-trail-guides',
    'title' => $categoryTitle,
    'store_ids' => [0],
    'is_active' => 1,
    'include_in_sidebar_tree' => '1',
    'display_mode' => 0,
]);
$privateCategoryId = $fixtures->findOrCreate($categories, 'category', [
    'identifier' => 'magelens-demo-editorial-planning',
    'title' => 'Editorial planning (MageLens demo)',
    'store_ids' => [0],
    'is_active' => 0,
]);

$articleTitle = 'How to plan a day hike (MageLens demo)';
$body = 'Check the route and pack water before leaving home.';
$publishedId = $fixtures->findOrCreate($posts, 'post', [
    'identifier' => 'magelens-demo-day-hike',
    'title' => $articleTitle,
    'store_ids' => [0],
    'categories' => [$categoryId],
    'is_active' => 1,
    'content' => "<p>$body</p>",
]);
$unrelatedTitle = 'How to store a bicycle (MageLens demo)';
$fixtures->findOrCreate($posts, 'post', [
    'identifier' => 'magelens-demo-store-a-bicycle',
    'title' => $unrelatedTitle,
    'store_ids' => [0],
    'categories' => [],
    'is_active' => 1,
    'content' => '<p>Keep it dry.</p>',
]);
$draftTitle = 'Unreleased trail guide (MageLens demo)';
$draftId = $fixtures->findOrCreate($posts, 'post', [
    'identifier' => 'magelens-demo-unreleased-trail-guide',
    'title' => $draftTitle,
    'store_ids' => [0],
    'categories' => [$categoryId],
    'is_active' => 0,
    'content' => '<p>This draft is private.</p>',
]);

if ($fixtures->createdRecords()) {
    $objects->get(TypeListInterface::class)->cleanType('full_page');
}
$categoryUrl = BlogFixtures::readResponse($categories->view($categoryId, (int) $store->getId()))['category_url'];
$postUrl = BlogFixtures::readResponse($posts->view($publishedId, (int) $store->getId()))['post_url'];
$path = routePath($objects->get(Url::class)->getBaseUrl());
$storePath = rtrim(routePath($store->getBaseUrl()), '/');
echo json_encode([
    'path' => $path,
    'category' => ['title' => $categoryTitle],
    'published' => ['title' => $articleTitle, 'body' => $body],
    'unrelated' => ['title' => $unrelatedTitle],
    'draft' => ['title' => $draftTitle, 'path' => "$storePath/blog/post/view/id/$draftId"],
    'privateCategory' => ['path' => "$storePath/blog/category/view/id/$privateCategoryId"],
    'warmupPaths' => [$path, routePath($categoryUrl), routePath($postUrl)],
], JSON_THROW_ON_ERROR), "\n";
