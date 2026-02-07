import postgres from "postgres";

async function testConnection() {
  const conn = postgres("postgres://postgres:postgres@localhost:5432/gator?sslmode=disable");
  
  try {
    console.log("Testing connection...");
    const result = await conn`SELECT 1 as test`;
    console.log("Connection successful:", result);
    
    console.log("\nTesting INSERT...");
    const insertResult = await conn`
      INSERT INTO users (name) VALUES ('testuser') 
      RETURNING id, name
    `;
    console.log("INSERT successful:", insertResult);
    
    console.log("\nTesting SELECT...");
    const selectResult = await conn`SELECT * FROM users`;
    console.log("SELECT successful:", selectResult);
    
    await conn.end();
  } catch (error) {
    console.error("Error:", error.message);
    console.error("Error code:", error.code);
  }
}

testConnection();
