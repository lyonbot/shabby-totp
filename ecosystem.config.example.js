module.exports = {
  apps: [
    {
      name: 'shabby-totp',
      script: 'node_modules/.bin/tsx',
      args: 'src/index.ts',
      watch: ['src'],
      ignore_watch: ['node_modules', 'logs', '*.db', '*.db-shm', '*.db-wal'],
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};
