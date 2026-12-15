const fs = require("fs/promises");

async function StreamWrite() {
  console.time("writeMany");

  const filePath = await fs.open("./test.txt", "w");

  const writeStream = filePath.createWriteStream();

  let i = 0;

  let writeAmount = 1000000;

  const writeMany = () => {
    while (i !== writeAmount) {
      const buffer = Buffer.from(`** ${i} **`, "utf-8");

      if (i === writeAmount - 1) {
        return writeStream.end(buffer);
      }

      if (!writeStream.write(buffer)) break;

      i++;
    }
  };

  writeMany();

  writeStream.on("drain", () => {
    writeMany();
  });

  writeStream.on("finish", () => {
    writeStream.close();
    console.timeEnd("writeMany");
  });
}

StreamWrite();
