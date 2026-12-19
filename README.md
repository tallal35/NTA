# NetScope — Network Traffic Analyzer

A browser-based network traffic export analyzer built with Next.js and TypeScript. It loads CSV or JSON traffic records, summarizes protocols and endpoints, flags a few simple patterns for manual review, and exports filtered results.

## Important deployment limitation

A normal Vercel web app cannot capture live packets from your computer, router, or network interface. This project analyzes traffic exports that you upload (for example, CSV exports from Wireshark or your own monitoring tool). File processing happens in the browser; uploaded data is not sent to an API.

For live packet capture, you would need a separate authorized local collector/agent running on a computer with access to the network interface. Vercel can host the dashboard, but it cannot act as that collector.

## Requirements

- Node.js 20.9 or newer
- npm
- Internet access for installing packages

## Run locally

1. Extract the ZIP.
2. Open the extracted `network-traffic-analyzer` folder in VS Code.
3. Open Terminal in VS Code.
4. Run:

```bash
npm install
npm run dev
```

5. Open http://localhost:3000

To make a production build:

```bash
npm run build
npm start
```

## Deploy to Vercel

1. Create a GitHub repository and upload/push the contents of this folder.
2. Sign in to Vercel and import that GitHub repository.
3. Framework preset: Next.js (usually detected automatically).
4. Build command: `npm run build`
5. Output directory: leave default/blank.
6. Deploy.

No environment variables are required.

## Accepted input formats

Upload `.csv` or `.json`.

CSV headers can use common alternatives, for example:

```csv
timestamp,source,destination,protocol,bytes,source_port,destination_port,info
2026-12-19 09:00:01,192.168.1.10,8.8.8.8,DNS,92,53122,53,DNS query
```

JSON can be an array of objects, or an object with a `packets` or `records` array:

```json
[
  {
    "timestamp": "2026-12-19 09:00:01",
    "source": "192.168.1.10",
    "destination": "8.8.8.8",
    "protocol": "DNS",
    "bytes": 92,
    "source_port": 53122,
    "destination_port": 53,
    "info": "DNS query"
  }
]
```

Common recognized field names:
- Time: `timestamp`, `time`, `datetime`, `date`
- Source: `source`, `src`, `src_ip`, `source_ip`
- Destination: `destination`, `dst`, `dst_ip`, `destination_ip`
- Protocol: `protocol`, `proto`
- Size: `bytes`, `length`, `packet_length`, `frame_len`, `size`
- Ports: `source_port` / `src_port` / `sport`, `destination_port` / `dst_port` / `dport`
- Details: `info`, `summary`, `description`

## Features

- Sample traffic dataset
- CSV and JSON import
- Summary cards for records, bytes, protocols, and endpoints
- Protocol distribution
- Top source and destination endpoints
- Working sidebar navigation to Overview, Traffic records, Protocols, and Review hints
- Clear data button with confirmation
- Search and protocol filter
- Export filtered results as CSV
- Heuristic review hints (not a security verdict)

## Responsible use

Only inspect traffic that you own or are authorized to analyze. Review hints are basic indicators and can produce false positives; they are not a substitute for professional security monitoring.
