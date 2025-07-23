import type { UnspentOutput, UnspentOutputBase } from "./OrdTransaction.js";
import type { Network, Psbt } from "bbqcoinjs-lib";
interface CreateSendBase {
    utxos: UnspentOutput[];
    toAddress: string;
    enableRBF?: boolean;
    signTransaction: (psbt: Psbt) => Promise<void>;
    changeAddress: string;
    feeRate?: number;
    network: Network;
    pubkey: string;
    calculateFee?: (tx: string, feeRate: number) => Promise<number>;
}
interface CreateSendBase1 {
    utxos: UTXO[];
    toAddress: string;
    enableRBF?: boolean;
    signTransaction?: (psbt: Psbt) => Promise<Psbt | void> | Psbt | void;
    changeAddress: string;
    feeRate?: number;
    network: Network;
    pubkey: string;
    calculateFee?: (tx: string, feeRate: number) => Promise<number>;
}
interface UTXO {
    txid?: string;
    txId?: string;
    vout?: number;
    outputIndex?: number;
    value?: number;
    satoshis?: number;
    scriptPubKey?: string;
    scriptPk?: string;
    hex?: string;
    rawHex?: string;
    status?: any;
}
export interface CreateSendBbq extends CreateSendBase1 {
    toAmount: number;
    receiverToPayFee?: boolean;
    feeCollectorAddress?: string;
    feePercentage?: number;
    exportWIFPrivateKey: Buffer;
}
export interface CreateSendOrd extends CreateSendBase {
    outputValue: number;
}
export interface CreateMultiSendOrd {
    utxos: UnspentOutputBase[];
    toAddress: string;
    signPsbtHex: (psbtHex: string) => Promise<string>;
    changeAddress: string;
    feeRate?: number;
    network?: Network;
    publicKey: string;
}
export interface AddInputProps {
    psbt: Psbt;
    utxo: UnspentOutputBase;
    publicKey: string;
    network: Network;
    sighashType?: number;
}
export {};
