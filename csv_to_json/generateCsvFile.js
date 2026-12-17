const { createWriteStream } = require("node:fs");
const { once } = require("node:events");

async function generateCsv(filePath, rows) {
  const out = createWriteStream(filePath);

  out.write("id,name,username,email,password,secret\n");

  for (let i = 1; i <= rows; i++) {
    const line = `${i},User ${i},user${i},user${i}@example.com,fakepass${i},fakesecret${i}\n`;

    // write() returns false when the buffer is full, so wait until it drains
    if (!out.write(line)) {
      await once(out, "drain");
    }
  }

  out.end();
  await once(out, "finish");
  console.log(`Wrote ${rows} rows to ${filePath}`);
}

generateCsv("./small.csv", 1000);
