# Data Processing CLI

Interactive REPL application for file system navigation and data processing, built with Node.js using only built-in modules and Streams API.

## Getting Started

```bash
npm run start
```

## Commands

### Navigation

| Command | Description |
|---------|-------------|
| `ls` | List files and folders in current directory |
| `cd <path>` | Change directory (relative or absolute) |
| `up` | Move up one directory level |
| `.exit` | Exit the application |

### File Processing

| Command | Description |
|---------|-------------|
| `count --input <file>` | Count lines, words, and characters |
| `hash --input <file> [--algorithm sha256\|md5\|sha512] [--save]` | Compute file hash |
| `hash-compare --input <file> --hash <hashfile> [--algorithm sha256\|md5\|sha512]` | Compare file hash against expected |

### Data Conversion

| Command | Description |
|---------|-------------|
| `csv-to-json --input <file> --output <file>` | Convert CSV to JSON |
| `json-to-csv --input <file> --output <file>` | Convert JSON to CSV |

### Encryption

| Command | Description |
|---------|-------------|
| `encrypt --input <file> --output <file> --password <pass>` | Encrypt file (AES-256-GCM) |
| `decrypt --input <file> --output <file> --password <pass>` | Decrypt file (AES-256-GCM) |

### Log Analysis

| Command | Description |
|---------|-------------|
| `log-stats --input <file> --output <file>` | Analyze log file using Worker Threads |

## Log Generator

```bash
node scripts/generate-logs.js --output logs.txt --lines 500000
```

## Technical Details

- Node.js >= 24.10.0, ES Modules, no external dependencies
- All file I/O via Streams API
- AES-256-GCM encryption with scrypt key derivation
- Parallel log processing with Worker Threads (one per CPU core)
