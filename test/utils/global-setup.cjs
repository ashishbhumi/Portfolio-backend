// Starts one in-memory MongoDB for the whole e2e run.
// Each test file gets its own database (see test-env.cjs).
const { MongoMemoryServer } = require('mongodb-memory-server');

module.exports = async () => {
  const server = await MongoMemoryServer.create();
  globalThis.__MONGO__ = server;
  process.env.TEST_MONGO_BASE_URI = server.getUri();
};
