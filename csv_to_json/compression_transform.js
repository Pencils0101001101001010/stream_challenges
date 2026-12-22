const { createReadStream, createWriteStream } = require("node:fs");
const { createGzip } = require("node:zlib");
const { pipeline } = require("node:stream/promises");
const { Transform } = require("node:stream");
const fs = require("node:fs");
const Loader = require("./loader");

//? After compression and transforming run:
//~ gunzip -c the fileZippedAndTransformed.json

class CsvToJson extends Transform {
  constructor() {
    super();
    this.leftOverString = "";
    this.headers = null;
    this.firstLine = true;
  }

  processLine(line) {
    if (line === undefined || line === "") return;
    //~On the first loop the headers is null and so it takes the first line which is the headers on the csv files and saves it to this.headers
    if (this.headers === null) {
      let header = line.split(",");
      this.headers = header;
    } else {
      let data = line.split(",");
      let jsonData = {};

      for (let i = 0; i < this.headers.length; i++) {
        jsonData[this.headers[i]] = data[i];
      }

      const transformedData = JSON.stringify(jsonData) + "\n";

      if (this.firstLine) {
        this.push("[");
        this.firstLine = false;
      } else {
        this.push(",");
      }

      this.push(transformedData);
    }
  }

  _transform(data, encoding, callback) {
    let chunkText = data.toString("utf-8");

    let chunk = this.leftOverString + chunkText;

    chunkText = chunk.split(/\r?\n/);

    this.leftOverString = chunkText.pop();

    for (let c of chunkText) {
      this.processLine(c);
    }

    callback();
  }

  _flush(callback) {
    this.processLine(this.leftOverString);
    if (this.firstLine) {
      this.push("[");
    }
    this.push("]");
    callback();
  }
}

async function compressionTransform() {
  const sourceFilePath = process.argv[2];
  const destinationFilePath = process.argv[3];

  if (!sourceFilePath) {
    return console.log("Please provide a source file path.");
  }

  if (!destinationFilePath) {
    return console.log("Please provide a destination file path.");
  }

  const size = fs.statSync(sourceFilePath).size;

  const loader = new Loader(size, "Transforming & compressing...");
  const csvToJson = new CsvToJson();

  try {
    await pipeline(
      createReadStream(sourceFilePath),
      loader,
      csvToJson,
      createGzip(),
      createWriteStream(destinationFilePath),
    );
    console.log("Pipeline succeeded.");
  } catch (error) {
    console.error("Pipeline failed.", error);
  }
}

compressionTransform();
