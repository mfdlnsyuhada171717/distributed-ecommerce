
const { Pool } = require('pg');

const shards = [
    {
        name: 'shard1',
        pool: new Pool({
            host: 'localhost',
            port: 5433,
            user: 'postgres',
            password: 'postgres123',
            database: 'ecommerce'
        })
    },
    {
        name: 'shard2',
        pool: new Pool({
            host: 'localhost',
            port: 5434,
            user: 'postgres',
            password: 'postgres123',
            database: 'ecommerce'
        })
    },
    {
        name: 'shard3',
        pool: new Pool({
            host: 'localhost',
            port: 5435,
            user: 'postgres',
            password: 'postgres123',
            database: 'ecommerce'
        })
    }
];

function getShard(id) {
    const index = (Number(id) - 1) % 3;
    return shards[index];
}

function getActiveShards() {
    const count = Math.min(
        Math.max(Number(process.env.SHARD_COUNT) || 3, 1),
        3
    );

    return shards.slice(0, count);
}

module.exports = {
    shards,
    getShard,
    getActiveShards
};
