// Unit tests never connect, but importing the database module needs an address. The demo-database tests
// (npm run test:demo) set the real one first.
process.env.MONGODB_URI ??= "mongodb://127.0.0.1:1/unit-tests-never-connect";
