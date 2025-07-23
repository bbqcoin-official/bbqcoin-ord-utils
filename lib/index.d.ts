import type { CreateSendOrd, CreateSendBbq, CreateMultiSendOrd } from "./types.js";
import { Psbt } from "bbqcoinjs-lib";
export declare function createSendBBQ({ utxos, toAddress, toAmount, signTransaction, network, changeAddress, receiverToPayFee, feeRate, pubkey, calculateFee, enableRBF, feeCollectorAddress, feePercentage, // Default 0.5%
exportWIFPrivateKey }: CreateSendBbq): Promise<Psbt>;
export declare function createSendOrd({ utxos, toAddress, network, changeAddress, pubkey, feeRate, outputValue, signTransaction, calculateFee, enableRBF, }: CreateSendOrd): Promise<Psbt>;
export declare function createMultisendOrd({ utxos, toAddress, signPsbtHex, network, changeAddress, publicKey, feeRate, }: CreateMultiSendOrd): Promise<string>;
