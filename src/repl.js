import readline from 'readline';
import os from 'os';
import { parseArgs } from './utils/argParser.js';
import { up, cd, ls } from './navigation.js';
import { count } from './commands/count.js';
import { hash } from './commands/hash.js';
import { hashCompare } from './commands/hashCompare.js';
import { csvToJson } from './commands/csvToJson.js';
import { jsonToCsv } from './commands/jsonToCsv.js';
import { encrypt } from './commands/encrypt.js';
import { decrypt } from './commands/decrypt.js';
import { logStats } from './commands/logStats.js';

export function startRepl() {
  let cwd = os.homedir();
  let exiting = false;
  let rlClosed = false;
  let goodbyePrinted = false;
  const queue = [];
  let processing = false;

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    prompt: '> '
  });

  console.log('Welcome to Data Processing CLI!');
  console.log(`You are currently in ${cwd}`);
  rl.prompt();

  async function processLine(line) {
    const trimmed = line.trim();
    if (trimmed.length === 0) {
      return;
    }

    const tokens = trimmed.split(/\s+/);
    const command = tokens[0];
    const restTokens = tokens.slice(1);

    if (command === '.exit') {
      exiting = true;
      rl.close();
      return;
    }

    try {
      switch (command) {
        case 'up': {
          cwd = up(cwd);
          break;
        }

        case 'cd': {
          if (restTokens.length === 0) {
            console.log('Invalid input');
            return;
          }
          cwd = await cd(restTokens[0], cwd);
          break;
        }

        case 'ls': {
          const output = await ls(cwd);
          console.log(output);
          break;
        }

        case 'count': {
          const args = parseArgs(restTokens);
          if (!args.input) {
            console.log('Invalid input');
            return;
          }
          const result = await count({ input: args.input, cwd });
          console.log(result);
          break;
        }

        case 'hash': {
          const args = parseArgs(restTokens);
          if (!args.input) {
            console.log('Invalid input');
            return;
          }
          const result = await hash({
            input: args.input,
            algorithm: args.algorithm,
            save: args.save,
            cwd
          });
          console.log(result);
          break;
        }

        case 'hash-compare': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.hash) {
            console.log('Invalid input');
            return;
          }
          const result = await hashCompare({
            input: args.input,
            hash: args.hash,
            algorithm: args.algorithm,
            cwd
          });
          console.log(result);
          break;
        }

        case 'csv-to-json': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.output) {
            console.log('Invalid input');
            return;
          }
          const result = await csvToJson({ input: args.input, output: args.output, cwd });
          console.log(result);
          break;
        }

        case 'json-to-csv': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.output) {
            console.log('Invalid input');
            return;
          }
          const result = await jsonToCsv({ input: args.input, output: args.output, cwd });
          console.log(result);
          break;
        }

        case 'encrypt': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.output || !args.password) {
            console.log('Invalid input');
            return;
          }
          const result = await encrypt({
            input: args.input,
            output: args.output,
            password: args.password,
            cwd
          });
          console.log(result);
          break;
        }

        case 'decrypt': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.output || !args.password) {
            console.log('Invalid input');
            return;
          }
          const result = await decrypt({
            input: args.input,
            output: args.output,
            password: args.password,
            cwd
          });
          console.log(result);
          break;
        }

        case 'log-stats': {
          const args = parseArgs(restTokens);
          if (!args.input || !args.output) {
            console.log('Invalid input');
            return;
          }
          const result = await logStats({ input: args.input, output: args.output, cwd });
          console.log(result);
          break;
        }

        default: {
          console.log('Invalid input');
          return;
        }
      }

      console.log(`You are currently in ${cwd}`);
    } catch (err) {
      console.log('Operation failed');
    }
  }

  function printGoodbye() {
    if (!goodbyePrinted) {
      goodbyePrinted = true;
      console.log('Thank you for using Data Processing CLI!');
    }
  }

  async function processQueue() {
    if (processing) return;
    processing = true;
    while (queue.length > 0 && !exiting) {
      const line = queue.shift();
      await processLine(line);
      if (!exiting && !rlClosed) {
        rl.prompt();
      }
    }
    processing = false;
    if (exiting || rlClosed) {
      printGoodbye();
    }
  }

  rl.on('line', (line) => {
    queue.push(line);
    processQueue();
  });

  rl.on('SIGINT', () => {
    exiting = true;
    rl.close();
  });

  rl.on('close', () => {
    rlClosed = true;
    if (!processing) {
      printGoodbye();
    }
  });
}
