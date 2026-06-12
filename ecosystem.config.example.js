module.exports = {
  apps: [
    {
      name: 'shabby-totp',
      script: './dist/index.js',
      watch: ['dist'],
      ignore_watch: ['node_modules', 'logs', '*.db', '*.db-shm', '*.db-wal'],
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
