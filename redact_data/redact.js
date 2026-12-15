const { Transform, pipeline } = require("node:stream");
const fs = require("node:fs/promises");

class SanitizeInput extends Transform {
  constructor(size) {
    super();
    this.size = size;
    this.totalByteRead = 0;
    this.lastLogPercentage = 0;
  }

  _transform(data, encoding, callback) {
    //*1 convert all text in the data to lowercase
    let userData = data.toString("utf8").toLowerCase();

    // const individualData = userData.split("");

    //*2 sanitize all secrets and passwords to ****
    //* locate the exact index of the value to be replaced by using regex:
    //~https://www.w3schools.com/tools/tool_regex.php
    //~https://www.w3schools.com/jsref/jsref_obj_regexp.asp
    const sensitiveData =
      /(?<="password": ")[^"]+|(?<="secret": ")[^"]+|(?<="email": ")[^"]+/g;
    userData = userData.replace(sensitiveData, "*************");
    // console.log(userData);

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

    callback(null, userData);
  }

  _final(callback) {
    //*3 add a timestamp on the end of all lines
    let date = new Date();
    let today = date.toString();
    console.log(`Time: ${today}`);
  }
}

(async () => {
  const inputFile = await fs.open("input.json", "r");
  const outputFile = await fs.open("output.json", "w");

  const stats = await inputFile.stat();
  const size = stats.size;
  // console.log(stats);

  const readStream = inputFile.createReadStream();
  const writeStream = outputFile.createWriteStream();

  const sanitize = new SanitizeInput(size);

  readStream.pipe(sanitize).pipe(writeStream);
})();
