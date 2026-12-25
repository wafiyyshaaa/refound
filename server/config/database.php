<?php

require_once __DIR__ . '/../vendor/autoload.php';

use Dotenv\Dotenv;
use MongoDB\Client;

$dotenv = Dotenv::createImmutable(__DIR__ . '/..');
$dotenv->load();

class Database
{
    private static $client;
    private static $database;

    public static function connect()
    {
        if (self::$database === null) {
            $uri = $_ENV['MONGODB_URI'];
            $databaseName = $_ENV['MONGODB_DATABASE'];

            self::$client = new Client($uri);
            self::$database = self::$client->selectDatabase($databaseName);
        }

        return self::$database;
    }
}
