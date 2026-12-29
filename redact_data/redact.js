const { Transform } = require("node:stream");
const { pipeline } = require("node:stream/promises");
const fs = require("node:fs/promises");

const SENSITIVE_DATA_REGEX =
  /(?<="password": ")[^"]+|(?<="secret": ")[^"]+|(?<="email": ")[^"]+/g;

class SanitizeInput extends Transform {
  constructor(size) {
    super();
    this.size = size;
    this.totalByteRead = 0;
    this.lastLogPercentage = 0;
    this.leftoverString = "";
  }

  _transform(data, encoding, callback) {
    //*1 convert all text in the data to lowercase
    let userData = data.toString("utf8").toLowerCase();

    // A chunk can end in the middle of a line, so join it to a new variable to store it and attach it back later
    let chunk = this.leftoverString + userData;

    let individualData = chunk.split(/\r?\n/);

    //~ The last item may be incomplete, so hold it until the next chunk arrives
    this.leftoverString = individualData.pop();

    //*2 sanitize all secrets and passwords to ****
    //* locate the exact index of the value to be replaced by using regex:
    //~https://www.w3schools.com/tools/tool_regex.php
    //~https://www.w3schools.com/jsref/jsref_obj_regexp.asp

    // userData = userData.replace(SENSITIVE_DATA_REGEX, "*************");

    //^ map runs the replace on every complete line and returns a new array. running the replace method like above will cause the masking functionality to break because lines that are not complete will not be masked
    const maskedData = individualData.map((wholeLine) =>
      wholeLine.replace(SENSITIVE_DATA_REGEX, "*************"),
    );

    //*4 add a progress log in percentages.
    this.totalByteRead = this.totalByteRead + data.length;
    let currentPercentLog = Math.floor((this.totalByteRead / this.size) * 100);

    if (currentPercentLog > this.lastLogPercentage) {
      console.log(`Sanitizing... ${currentPercentLog}%`);
      this.lastLogPercentage = currentPercentLog;
    }
    if (currentPercentLog === 100) {
      console.log("Sanitizing Complete");
    }

    //~this is to insure that the format of the output file is as a json files format with each key + value pair starting on a new line
    let joinLine = "";
    if (maskedData.length > 0) {
      joinLine = maskedData.join("\n") + "\n";
    }

    callback(null, joinLine);
  }

  _flush(callback) {
    //~push leftover data with masking replace

    this.push(
      this.leftoverString.replace(SENSITIVE_DATA_REGEX, "*************"),
    );

    //*3 add a timestamp on the end of all lines
    let date = new Date();
    let today = date.toString();
    console.log(`Time: ${today}`);
    callback();
  }
}

(async () => {
  const inputFile = await fs.open("input.json", "r");
  const outputFile = await fs.open("output.json", "w");

  const stats = await inputFile.stat();
  const size = stats.size;
  // console.log(stats);

  const readStream = inputFile.createReadStream({
    highWaterMark: 8,
    encoding: "utf-8",
  });
  const writeStream = outputFile.createWriteStream();

  const sanitize = new SanitizeInput(size);
  try {
    await pipeline(readStream, sanitize, writeStream);
  } catch (error) {
    console.log(error.message);
  }
})();
