![bbqcoin-ord-utils](assets/bbqcoin-wallet-desktop-app-banner.png)

# bbqcoin-ord-utils: TypeScript ordinals utilities for the BBQCoin network

Helpers for ordinals and inscription workflows, written in TypeScript.

<p align="center"><a href="https://github.com/bbqcoin-official/BBQCoin-wallet/blob/HEAD/LICENSE"><img src="assets/badge-license.svg" alt="License"></a> <a href="https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest"><img src="assets/badge-release.svg" alt="Release"></a></p>

## Downloads - v0.10.4.1

<p align="center"><a href="https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-windows.exe"><img src="assets/download-windows.svg" alt="Download Windows"></a> <a href="https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-macos.dmg"><img src="assets/download-macos.svg" alt="Download macOS"></a> <a href="https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-linux.zip"><img src="assets/download-linux.svg" alt="Download Linux"></a></p>

| Platform | Requirements | File |
| --- | --- | --- |
| <img src="assets/platform-windows.svg" alt="platform Windows"> | Windows 10 (1909) or later, 64-bit | [`BBQCoin-wallet-v0.10.4.1-windows.exe`](https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-windows.exe) |
| <img src="assets/platform-macos.svg" alt="platform macOS"> | macOS 12 or later | [`BBQCoin-wallet-v0.10.4.1-macos.dmg`](https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-macos.dmg) |
| <img src="assets/platform-linux.svg" alt="platform Linux"> | x64, Ubuntu 20.04 or later, or equivalent | [`BBQCoin-wallet-v0.10.4.1-linux.zip`](https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest/download/BBQCoin-wallet-v0.10.4.1-linux.zip) |


> This repository is a developer library. The downloads above are the companion BBQCoin Wallet desktop app for Windows, macOS and Linux.

## What this repository does

bbqcoin-ord-utils is a TypeScript utility library for ordinals and inscription work on the BBQCoin network. Ordinals track individual units of a coin in the order they were mined, and inscriptions attach data to those units. The tools that work with inscriptions share a set of common tasks: reading and writing inscription payloads, tracking ordinal numbers and preparing data for transactions. This library gathers those helpers in one place so that other TypeScript projects do not have to rewrite them.

The library is written in TypeScript and ships both source and built output. The `src` folder holds the source files, and the `lib` folder holds the compiled output that applications import. The package manifest describes the package name, entry points and dependencies. The project follows the ord tooling conventions for inscription data, and its own LICENSE file carries the ISC license with a copyright line for 2022 by Unisat.

The library works on data. It does not hold keys, does not sign payments and does not ask for a recovery phrase. Any transaction that carries inscription data is still signed by the wallet or tooling that owns the keys.

## Who uses it

Developers who build inscription tools for BBQCoin use this library. That includes teams that build minting tools, marketplaces, indexers and wallets with inscription support. A developer who works in TypeScript can import the helpers instead of reimplementing payload formats from the ord conventions.

The library is also useful for scripts and internal tooling: a batch job that checks inscription data, a service that validates user input before a transaction is built, or a test suite that needs sample inscription payloads. Teams that write in Rust use [rust-bbqcoincore-rpc](https://github.com/bbqcoin-official/rust-bbqcoincore-rpc) for node access, and teams that need general transaction building use [bbqcoinjs-lib](https://github.com/bbqcoin-official/bbqcoinjs-lib). The three repositories are separate on purpose, so a project can take only the pieces it needs.

## Setup

The library needs a Node.js environment with a package manager.

1. Install a current Node.js release, which brings npm with it.
2. Clone the repository from the bbqcoin-official account, or add it to your project as a dependency from its repository address.
3. Install the package dependencies with your package manager, using the manifest in the repository root.
4. Import the helpers you need from the package entry point in your TypeScript or JavaScript code.
5. Build the project when you change the source, so that the `lib` output matches `src`.

Read the source files in `src` before you depend on a helper in a project that handles real coins. Inscription data that reaches the chain is final, so validate inputs before you build a transaction and test with small amounts first.

## How the library fits an inscription workflow

An inscription workflow on BBQCoin moves through a few stages. First you decide what data the inscription carries and format it. Next you find the ordinal unit that will hold it and prepare the transaction data around that unit. Then a wallet or signer builds and signs a transaction with the data, and the network records it in a block. After that, indexers and explorers read the chain and show the inscription to users.

bbqcoin-ord-utils covers the data side of those stages. Its helpers work with the inscription payload and the ordinal conventions that the ord ecosystem uses, so a TypeScript project can prepare and inspect data without rewriting the format code. The library leaves key management, signing and broadcasting to the wallet or service that owns them. That split keeps the utility safe to use in scripts and web tools where no key should live.

A developer can combine the library with [bbqcoinjs-lib](https://github.com/bbqcoin-official/bbqcoinjs-lib) for the transaction step and test the result against a node. Keep sample data small, check the payload bytes before you sign, and confirm the inscription on a block explorer after the transaction confirms. The [block explorer guide](https://github.com/bbqcoin-official/bbqcoin-wallet-guides/blob/HEAD/bbqcoin-block-explorer.md) shows how a transaction appears on the public chain.

## Contents

| Path | Purpose |
| --- | --- |
| package.json | Package manifest with name, entry points, scripts and dependencies |
| src | TypeScript source files for the ordinals and inscription helpers |
| lib | Compiled JavaScript output that applications import |
| LICENSE | ISC license text with the 2022 copyright line |
| README.md | Short introduction in the repository root |

## Documentation and license

The companion desktop wallet and its release files live in the [BBQCoin-wallet](https://github.com/bbqcoin-official/BBQCoin-wallet) repository. For help with the wallet, see [bbqcoin-wallet-guides](https://github.com/bbqcoin-official/bbqcoin-wallet-guides); for the built-in swap, see [bbqcoin-swap-guides](https://github.com/bbqcoin-official/bbqcoin-swap-guides); for safety and project facts, see [bbqcoin-security-guides](https://github.com/bbqcoin-official/bbqcoin-security-guides).

The repository LICENSE file carries the ISC license, copyright 2022 Unisat. The companion app states the MIT license in the [BBQCoin-wallet](https://github.com/bbqcoin-official/BBQCoin-wallet) repository README. The newest desktop wallet files for people who want to hold and send BQC sit on the release page at https://github.com/bbqcoin-official/BBQCoin-wallet/releases/latest.
