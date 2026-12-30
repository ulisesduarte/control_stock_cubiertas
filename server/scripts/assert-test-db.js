import "dotenv/config";

// seguridad: los tests borran todo, así que solo corren contra una base cuyo nombre termine en _test
const dbName = new URL(process.env.DATABASE_URL).pathname.slice(1);
if (!dbName.endsWith("_test")) {
    throw new Error(`Los tests borran datos: no se corren contra la base "${dbName}"`);
}
