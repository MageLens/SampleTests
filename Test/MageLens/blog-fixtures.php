<?php
/* Copyright (c)  MageLens */

declare(strict_types=1);

use Magefan\Blog\Api\ManagementInterface;
use Magento\Framework\App\ResourceConnection;

final class BlogFixtures
{
    private bool $created = false;

    public function __construct(private ResourceConnection $database)
    {
    }

    /**
     * Find a reserved Blog URL key or create it through the service behind the REST API.
     * Refuse to reuse a record whose content, publication state or relationships have changed.
     */
    public function findOrCreate(ManagementInterface $api, string $entity, array $fields): int
    {
        $table = "magefan_blog_$entity";
        $key = $fields['identifier'];
        $record = $this->find($table, $key);
        if ($record === null) {
            self::readResponse($api->create(json_encode($fields, JSON_THROW_ON_ERROR)));
            $record = $this->find($table, $key)
                ?? throw new RuntimeException("Magefan Blog did not save fixture $key.");
            $this->created = true;
        }

        foreach ($fields as $field => $value) {
            if (is_scalar($value) && (string) ($record[$field] ?? '') !== (string) $value) {
                throw new RuntimeException("Magefan Blog fixture $key has a different $field.");
            }
        }

        $idColumn = "{$entity}_id";
        $id = (int) $record[$idColumn];
        $this->verifyLinks($key, "{$table}_store", $idColumn, $id, 'store_id', $fields['store_ids']);
        if (isset($fields['categories'])) {
            $this->verifyLinks($key, "{$table}_category", $idColumn, $id, 'category_id', $fields['categories']);
        }
        return $id;
    }

    public function createdRecords(): bool
    {
        return $this->created;
    }

    /** Decode a management API result, which may report an error inside a successful response. */
    public static function readResponse(string $response): array
    {
        $record = json_decode($response, true, flags: JSON_THROW_ON_ERROR);
        if (!is_array($record) || isset($record['error'])) {
            throw new RuntimeException('Magefan Blog API rejected the sample fixture.');
        }
        return $record;
    }

    private function find(string $table, string $key): ?array
    {
        $connection = $this->database->getConnection();
        $select = $connection->select()->from($this->database->getTableName($table))
            ->where('identifier = ?', $key)->limit(2);
        $records = $connection->fetchAll($select);
        if (count($records) > 1) {
            throw new RuntimeException("Magefan Blog fixture $key matches more than one record.");
        }
        return $records[0] ?? null;
    }

    private function verifyLinks(
        string $key,
        string $table,
        string $idColumn,
        int $id,
        string $link,
        array $expected
    ): void {
        $connection = $this->database->getConnection();
        $select = $connection->select()->from($this->database->getTableName($table), [$link])
            ->where("$idColumn = ?", $id)->order($link);
        if (array_map('intval', $connection->fetchCol($select)) !== $expected) {
            throw new RuntimeException("Magefan Blog fixture $key has different $link associations.");
        }
    }
}
