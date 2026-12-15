const fs = require("fs");
const { pipeline } = require("node:stream");
const path = require("node:path");

async function copyFile() {
  const filePath = process.argv[2];
  const newCopyFilePath = process.argv[3];

  if (filePath === "help" || filePath === undefined) {
    return console.log(
      "How to copy files \n run:  node file_copier.js theFilePath.toCopy FileNewName.extension \n e.g node file_copier.js /home/sj/file-crypto-tool/encrypt.js  encrypt.js",
    );
  } else if (newCopyFilePath === undefined) {
    return console.log("Make sure to give your new copied file a name");
  }

  const createNewFolder = path.join(__dirname, "copies");
  const addFileToCopiesFolder = path.join(
    createNewFolder,
    `${newCopyFilePath}`,
  );

  fs.mkdirSync(createNewFolder, { recursive: true });

  const fileReadStream = fs.createReadStream(filePath);
  const fileWriteStream = fs.createWriteStream(`${addFileToCopiesFolder}`);

  pipeline(fileReadStream, fileWriteStream, (err) => {
    if (err) {
      console.error("Pipeline failed.", err);
    } else {
      console.log("Pipeline succeeded.");
    }
  });
}

copyFile();
