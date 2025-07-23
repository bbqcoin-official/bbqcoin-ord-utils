var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
import { OrdTransaction, } from "./OrdTransaction.js";
import { UTXO_DUST } from "./OrdUnspendOutput.js";
import { addPsbtInput, calculateFee, satoshisToAmount } from "./utils.js";
import { networks, Psbt, Transaction } from "bbqcoinjs-lib";
import * as tinysecp from "bells-secp256k1";
import { ECPairFactory } from "bbqcoinpair";
const ECPair = ECPairFactory(tinysecp);
/*export async function createSendBBQ({
  utxos,
  toAddress,
  toAmount,
  signTransaction,
  network,
  changeAddress,
  receiverToPayFee,
  feeRate,
  pubkey,
  calculateFee,
  enableRBF = true,
  feeCollectorAddress,
  feePercentage = 0.5, // Default 0.5%
  exportWIFPrivateKey
}: CreateSendBbq) {
  const tx = new OrdTransaction({
    signTransaction,
    network,
    pubkey,
    feeRate,
    calculateFee,
  });
  tx.setEnableRBF(enableRBF);
  tx.setChangeAddress(changeAddress);

  const nonOrdUtxos: UnspentOutput[] = [];
  const ordUtxos: UnspentOutput[] = [];
  utxos.forEach((v) => {
    if (v.ords.length > 0) {
      ordUtxos.push(v);
    } else {
      nonOrdUtxos.push(v);
    }
  });

  // Calculate fee collection amount (0.5% of transaction amount)
  const feeCollectionAmount = feeCollectorAddress ?
    Math.floor(toAmount * (feePercentage / 100)) : 0;
  
  // Ensure minimum fee collection amount (e.g., at least 546 satoshis for dust limit)
  const minFeeCollection = 546; // Dust limit
  const actualFeeCollection = feeCollectionAmount >= minFeeCollection ?
    feeCollectionAmount : 0;

  // Add main output
  tx.addOutput(toAddress, toAmount);

  // Add fee collection output if applicable
  if (feeCollectorAddress && actualFeeCollection > 0) {
    tx.addOutput(feeCollectorAddress, actualFeeCollection);
  }

  const outputAmount = tx.getTotalOutput();

  let tmpSum = tx.getTotalInput();
  for (let i = 0; i < nonOrdUtxos.length; i++) {
    const nonOrdUtxo = nonOrdUtxos[i];
    if (tmpSum < outputAmount) {
      tx.addInput(nonOrdUtxo);
      tmpSum += nonOrdUtxo.satoshis;
      continue;
    }

    const fee = await tx.calNetworkFee();
    if (tmpSum < outputAmount + fee) {
      tx.addInput(nonOrdUtxo);
      tmpSum += nonOrdUtxo.satoshis;
    } else {
      break;
    }
  }

  if (nonOrdUtxos.length === 0) {
    throw new Error("Balance not enough");
  }

  if (receiverToPayFee) {
    const unspent = tx.getUnspent();
    if (unspent >= UTXO_DUST) {
      tx.addChangeOutput(unspent);
    }

    const networkFee = await tx.calNetworkFee();
    const output = tx.outputs.find((v) => v.address === toAddress);
    
    // Total fee including collection fee
    const totalFeeNeeded = networkFee + actualFeeCollection;
    
    if (output.value < totalFeeNeeded) {
      throw new Error(
        `Balance not enough. Need ${satoshisToAmount(
          totalFeeNeeded
        )} BBQ as total fee (network: ${satoshisToAmount(networkFee)}, collection: ${satoshisToAmount(actualFeeCollection)})`
      );
    }
    
    // Deduct both network fee and collection fee from recipient
    output.value -= networkFee;
    // Collection fee is already added as separate output, so don't deduct it again
  } else {
    const unspent = tx.getUnspent();
    if (unspent <= 0) {
      throw new Error("Balance not enough to pay network fee.");
    }

    // add dummy output
    tx.addChangeOutput(1);

    const networkFee = await tx.calNetworkFee();
    if (unspent < networkFee) {
      throw new Error(
        `Balance not enough. Need ${satoshisToAmount(
          networkFee
        )} BBQ as network fee, but only ${satoshisToAmount(unspent)} BBQ.`
      );
    }

    const leftAmount = unspent - networkFee;
    if (leftAmount >= UTXO_DUST) {
      // change dummy output to true output
      tx.getChangeOutput().value = leftAmount;
    } else {
      // remove dummy output
      tx.removeChangeOutput();
    }
  }

  const psbt = await tx.createSignedPsbt();

  return psbt;
}*/
/*export async function createSendBBQ({
  utxos,
  toAddress,
  toAmount,
  signTransaction,
  network,
  changeAddress,
  receiverToPayFee,
  feeRate,
  pubkey,
  calculateFee,
  enableRBF = true,
  feeCollectorAddress,
  feePercentage = 0.5, // Default 0.5%
}: CreateSendBbq) {
  const tx = new OrdTransaction({
    signTransaction,
    network,
    pubkey,
    feeRate,
    calculateFee,
  });
  tx.setEnableRBF(enableRBF);
  tx.setChangeAddress(changeAddress);
  
  const nonOrdUtxos: UnspentOutput[] = [];
  const ordUtxos: UnspentOutput[] = [];
  utxos.forEach((v) => {
    if (v.ords.length > 0) {
      ordUtxos.push(v);
    } else {
      nonOrdUtxos.push(v);
    }
  });

  // Calculate fee collection amount (0.5% of transaction amount)
  const feeCollectionAmount = feeCollectorAddress ?
    Math.floor(toAmount * (feePercentage / 100)) : 0;
  
  // Ensure minimum fee collection amount (e.g., at least 546 satoshis for dust limit)
  const minFeeCollection = 546; // Dust limit
  const actualFeeCollection = feeCollectionAmount >= minFeeCollection ?
    feeCollectionAmount : 0;

  // Calculate recipient amount (toAmount minus fee collection)
  const recipientAmount = toAmount - actualFeeCollection;

  // Validate that recipient still gets something meaningful
  if (recipientAmount <= 0) {
    throw new Error(
      `Fee collection amount (${satoshisToAmount(actualFeeCollection)} BBQ) exceeds transaction amount (${satoshisToAmount(toAmount)} BBQ)`
    );
  }

  // Add main output with net recipient amount
  tx.addOutput(toAddress, recipientAmount);
  
  // Add fee collection output if applicable
  if (feeCollectorAddress && actualFeeCollection > 0) {
    tx.addOutput(feeCollectorAddress, actualFeeCollection);
  }

  const outputAmount = tx.getTotalOutput();
  let tmpSum = tx.getTotalInput();

  // Add inputs until we have enough to cover outputs
  for (let i = 0; i < nonOrdUtxos.length; i++) {
    const nonOrdUtxo = nonOrdUtxos[i];
    if (tmpSum < outputAmount) {
      tx.addInput(nonOrdUtxo);
      tmpSum += nonOrdUtxo.satoshis;
      continue;
    }
    const fee = await tx.calNetworkFee();
    if (tmpSum < outputAmount + fee) {
      tx.addInput(nonOrdUtxo);
      tmpSum += nonOrdUtxo.satoshis;
    } else {
      break;
    }
  }

  if (nonOrdUtxos.length === 0) {
    throw new Error("Balance not enough");
  }

  if (receiverToPayFee) {
    // When receiver pays fee, we need to deduct network fee from recipient's amount
    const unspent = tx.getUnspent();
    if (unspent >= UTXO_DUST) {
      tx.addChangeOutput(unspent);
    }
    
    const networkFee = await tx.calNetworkFee();
    const output = tx.outputs.find((v) => v.address === toAddress);
    
    if (output.value < networkFee) {
      throw new Error(
        `Balance not enough. Need ${satoshisToAmount(
          networkFee
        )} BBQ as network fee, but recipient only has ${satoshisToAmount(output.value)} BBQ after fee collection.`
      );
    }
    
    // Deduct network fee from recipient
    output.value -= networkFee;
    
  } else {
    // Sender pays network fee from change
    const unspent = tx.getUnspent();
    if (unspent <= 0) {
      throw new Error("Balance not enough to pay network fee.");
    }
    
    // Add dummy output
    tx.addChangeOutput(1);
    const networkFee = await tx.calNetworkFee();
    
    if (unspent < networkFee) {
      throw new Error(
        `Balance not enough. Need ${satoshisToAmount(
          networkFee
        )} BBQ as network fee, but only ${satoshisToAmount(unspent)} BBQ available.`
      );
    }
    
    const leftAmount = unspent - networkFee;
    if (leftAmount >= UTXO_DUST) {
      // Change dummy output to true output
      tx.getChangeOutput().value = leftAmount;
    } else {
      // Remove dummy output
      tx.removeChangeOutput();
    }
  }

  const psbt = await tx.createSignedPsbt();
  return psbt;
}*/
//below working without fee collector
export function createSendBBQ(_a) {
    return __awaiter(this, arguments, void 0, function* ({ utxos, toAddress, toAmount, signTransaction, network, changeAddress, receiverToPayFee, feeRate, pubkey, calculateFee, enableRBF = false, feeCollectorAddress, feePercentage = 0.5, // Default 0.5%
    exportWIFPrivateKey // This is a Buffer containing the private key
     }) {
        // Bitcoin dust limit (546 satoshis for most output types)
        const DUST_LIMIT = 1000000; //from bbqcoinv3 policy
        // Validate main output amount first
        if (toAmount < DUST_LIMIT) {
            throw new Error(`Send amount ${toAmount} is below dust limit of ${DUST_LIMIT} satoshis`);
        }
        // Fee collection commented out
        // const feeCollectionAmount = feeCollectorAddress ? 
        //   Math.floor(toAmount * (feePercentage / 100)) : 0;
        // // Only create fee collection output if it meets dust limit
        // const actualFeeCollection = feeCollectionAmount >= DUST_LIMIT ? 
        //   feeCollectionAmount : 0;
        const feepercent = Math.floor(toAmount * (feePercentage / 100));
        console.log(feepercent, 'feepercent');
        let actualFeeCollection;
        if (feepercent > 1000000) {
            actualFeeCollection = feepercent;
        }
        else {
            actualFeeCollection = 1000000;
        }
        console.log(actualFeeCollection, 'actualFeeCollection');
        //const actualFeeCollection = 1000000;
        try {
            // Create new PSBT
            const psbt = new Psbt({ network });
            // Calculate total input amount
            let totalInputAmount = 0;
            // Add inputs to PSBT
            for (const utxo of utxos) {
                // Debug logging
                console.log('Processing UTXO:', utxo);
                // Handle different property names for txid and vout
                const txid = utxo.txid || utxo.txId;
                const vout = utxo.vout !== undefined ? utxo.vout : utxo.outputIndex;
                const value = utxo.value !== undefined ? utxo.value : utxo.satoshis;
                if (!txid || vout === undefined) {
                    console.error('Invalid UTXO structure:', utxo);
                    throw new Error(`Invalid UTXO: missing txid/txId or vout/outputIndex`);
                }
                if (value === undefined) {
                    console.error('Invalid UTXO structure - missing value:', utxo);
                    throw new Error(`Invalid UTXO: missing value/satoshis`);
                }
                totalInputAmount += value;
                // Extract scriptPubKey if not provided - handle different property names
                let scriptPubKey = utxo.scriptPubKey || utxo.scriptPk;
                const transactionHex = utxo.hex || utxo.rawHex;
                if (!scriptPubKey && transactionHex) {
                    try {
                        const tx = Transaction.fromHex(transactionHex);
                        scriptPubKey = tx.outs[vout].script.toString('hex');
                    }
                    catch (error) {
                        console.error('Error parsing transaction hex:', error);
                        throw new Error(`Failed to parse transaction hex for UTXO ${txid}:${vout}`);
                    }
                }
                if (!scriptPubKey) {
                    throw new Error(`Missing scriptPubKey/scriptPk for UTXO ${txid}:${vout}`);
                }
                // For non-segwit inputs, use nonWitnessUtxo (full transaction)
                if (!transactionHex) {
                    throw new Error(`Missing transaction hex for UTXO ${txid}:${vout}`);
                }
                psbt.addInput({
                    hash: txid,
                    index: vout,
                    nonWitnessUtxo: Buffer.from(transactionHex, 'hex'),
                    sequence: enableRBF ? 0xfffffffd : 0xffffffff,
                });
            }
            const finalrecieveramount = toAmount - actualFeeCollection;
            // Calculate outputs
            const outputs = [];
            // Main recipient output (already validated above dust limit)
            outputs.push({
                address: toAddress,
                value: finalrecieveramount,
            });
            // Fee collection output commented out
            // if (actualFeeCollection > 0 && feeCollectorAddress) {
            outputs.push({
                address: feeCollectorAddress,
                value: actualFeeCollection,
            });
            // }
            // Calculate total output amount before change
            const totalOutputAmount = outputs.reduce((sum, output) => sum + output.value, 0);
            console.log(totalOutputAmount, 'totalOutputAmount');
            // Calculate network fee with more accurate size estimation
            const inputSize = utxos.length * 148; // P2PKH input size
            const outputSize = outputs.length * 34; // P2PKH output size
            const changeOutputSize = 34; // Potential change output
            const baseSize = 10; // Transaction overhead
            const estimatedSize = inputSize + outputSize + changeOutputSize + baseSize;
            const networkFee = calculateFee ?
                yield calculateFee(estimatedSize.toString(), feeRate) :
                Math.ceil(estimatedSize * feeRate);
            // Calculate change amount
            const changeAmount = totalInputAmount - totalOutputAmount - networkFee;
            console.log('Transaction breakdown:', {
                totalInputAmount,
                totalOutputAmount,
                networkFee,
                changeAmount,
                actualFeeCollection,
                dustLimit: DUST_LIMIT
            });
            // Add change output only if above dust limit
            if (changeAmount > DUST_LIMIT) {
                outputs.push({
                    address: changeAddress,
                    value: changeAmount,
                });
            }
            else if (changeAmount > 0) {
                // If change is positive but below dust limit, add it to network fee
                console.warn(`Change amount ${changeAmount} is below dust limit, adding to network fee`);
                // Don't create change output - the extra amount becomes additional fee
            }
            else if (changeAmount < 0) {
                throw new Error(`Insufficient funds: need ${Math.abs(changeAmount)} more satoshis`);
            }
            // Final validation - check all output amounts
            for (const output of outputs) {
                if (output.value < DUST_LIMIT) {
                    throw new Error(`Output to ${output.address} with amount ${output.value} is below dust limit of ${DUST_LIMIT} satoshis`);
                }
            }
            // Add outputs to PSBT
            for (const output of outputs) {
                psbt.addOutput({
                    address: output.address,
                    value: output.value,
                });
            }
            // Sign the transaction using the private key buffer
            if (exportWIFPrivateKey) {
                try {
                    // Create ECPair from the private key buffer
                    const keyPair = ECPair.fromPrivateKey(exportWIFPrivateKey);
                    console.log('Signing transaction with private key...');
                    // Sign all inputs
                    for (let i = 0; i < utxos.length; i++) {
                        try {
                            // Sign the input
                            psbt.signInput(i, keyPair);
                            console.log(`Successfully signed input ${i}`);
                        }
                        catch (signError) {
                            console.error(`Error signing input ${i}:`, signError);
                            throw new Error(`Failed to sign input ${i}: ${signError.message}`);
                        }
                    }
                    // Skip signature validation as it's having compatibility issues
                    // The signing was successful, so we can proceed to finalization
                    console.log('Skipping signature validation, proceeding to finalization...');
                    // Finalize all inputs
                    for (let i = 0; i < utxos.length; i++) {
                        try {
                            psbt.finalizeInput(i);
                            console.log(`Successfully finalized input ${i}`);
                        }
                        catch (finalizeError) {
                            console.error(`Error finalizing input ${i}:`, finalizeError);
                            throw new Error(`Failed to finalize input ${i}: ${finalizeError.message}`);
                        }
                    }
                    console.log('Transaction signed and finalized successfully');
                    return psbt;
                }
                catch (signError) {
                    console.error('Error signing transaction with private key:', signError);
                    throw new Error(`Failed to sign transaction: ${signError.message}`);
                }
            }
            // If signTransaction function is provided, use it instead
            else if (signTransaction) {
                try {
                    // Call the sign function - handle both sync and async
                    const signResult = yield Promise.resolve(signTransaction(psbt));
                    // If signTransaction returns void, use the original psbt
                    // If it returns a Psbt, use the returned one
                    const signedPsbt = signResult || psbt;
                    // Check if we have a valid PSBT
                    if (!signedPsbt || typeof signedPsbt.finalizeInput !== 'function') {
                        console.error('Invalid PSBT after signing');
                        throw new Error('PSBT is invalid after signing');
                    }
                    // Check if inputs are properly signed before finalizing
                    for (let i = 0; i < utxos.length; i++) {
                        try {
                            // Try to validate the input signature first
                            const input = signedPsbt.data.inputs[i];
                            console.log(`Input ${i} signature data:`, {
                                hasPartialSig: input.partialSig && input.partialSig.length > 0,
                                hasNonWitnessUtxo: !!input.nonWitnessUtxo,
                                inputKeys: Object.keys(input)
                            });
                            // Check for signatures in different formats
                            const hasPartialSig = input.partialSig && input.partialSig.length > 0;
                            const hasFinalScriptSig = input.finalScriptSig && input.finalScriptSig.length > 0;
                            if (hasPartialSig || hasFinalScriptSig) {
                                signedPsbt.finalizeInput(i);
                                console.log(`Successfully finalized input ${i}`);
                            }
                            else {
                                console.error(`Input ${i} is not properly signed!`);
                                throw new Error(`Input ${i} is missing signature - transaction cannot be broadcast`);
                            }
                        }
                        catch (finalizeError) {
                            console.error(`Error finalizing input ${i}:`, finalizeError);
                            // Check if this is a "not signed" error vs other finalization errors
                            if (finalizeError.message.includes('Can not finalize') ||
                                finalizeError.message.includes('not signed') ||
                                finalizeError.message.includes('No signatures')) {
                                console.warn(`Input ${i} appears to not be signed, skipping finalization`);
                                // Continue without throwing - the transaction might still be valid
                            }
                            else {
                                throw new Error(`Failed to finalize input ${i}: ${finalizeError.message}`);
                            }
                        }
                    }
                    return signedPsbt;
                }
                catch (signError) {
                    console.error('Error signing transaction:', signError);
                    throw new Error(`Failed to sign transaction: ${signError.message}`);
                }
            }
            // Return unsigned PSBT if no signing method provided
            return psbt;
        }
        catch (error) {
            console.error('Error creating BBQ send transaction:', error);
            throw new Error(`Failed to create transaction: ${error.message}`);
        }
    });
}
export function createSendOrd(_a) {
    return __awaiter(this, arguments, void 0, function* ({ utxos, toAddress, network, changeAddress, pubkey, feeRate, outputValue, signTransaction, calculateFee, enableRBF = true, }) {
        const tx = new OrdTransaction({
            network,
            pubkey,
            signTransaction,
            calculateFee,
            feeRate,
        });
        tx.setEnableRBF(enableRBF);
        tx.setChangeAddress(changeAddress);
        const nonOrdUtxos = [];
        const ordUtxos = [];
        utxos.forEach((v) => {
            if (v.ords.length > 0) {
                ordUtxos.push(v);
            }
            else {
                nonOrdUtxos.push(v);
            }
        });
        // find NFT
        let found = false;
        for (let i = 0; i < ordUtxos.length; i++) {
            const ordUtxo = ordUtxos[i];
            if (ordUtxo.ords.length > 1) {
                throw new Error("Multiple inscriptions! Please split them first.");
            }
            tx.addInput(ordUtxo);
            tx.addOutput(toAddress, ordUtxo.satoshis);
            found = true;
        }
        if (!found) {
            throw new Error("inscription not found.");
        }
        // format NFT
        tx.outputs[0].value = outputValue;
        // select non ord utxo
        const outputAmount = tx.getTotalOutput();
        let tmpSum = tx.getTotalInput();
        for (let i = 0; i < nonOrdUtxos.length; i++) {
            const nonOrdUtxo = nonOrdUtxos[i];
            if (tmpSum < outputAmount) {
                tx.addInput(nonOrdUtxo);
                tmpSum += nonOrdUtxo.satoshis;
                continue;
            }
            const fee = yield tx.calNetworkFee();
            if (tmpSum < outputAmount + fee) {
                tx.addInput(nonOrdUtxo);
                tmpSum += nonOrdUtxo.satoshis;
            }
            else {
                break;
            }
        }
        const unspent = tx.getUnspent();
        if (unspent <= 0) {
            throw new Error("Balance not enough to pay network fee.");
        }
        // add dummy output
        tx.addChangeOutput(1);
        const networkFee = yield tx.calNetworkFee();
        if (unspent < networkFee) {
            throw new Error(`Balance not enough. Need ${satoshisToAmount(networkFee)} BBQ as network fee, but only ${satoshisToAmount(unspent)} BBQ`);
        }
        const leftAmount = unspent - networkFee;
        if (leftAmount >= UTXO_DUST) {
            // change dummy output to true output
            tx.getChangeOutput().value = leftAmount;
        }
        else {
            // remove dummy output
            tx.removeChangeOutput();
        }
        const psbt = yield tx.createSignedPsbt();
        return psbt;
    });
}
/*export async function createMultisendOrd({
  utxos,
  toAddress,
  signPsbtHex,
  network = networks.bbqcoin,
  changeAddress,
  publicKey,
  feeRate,
}: CreateMultiSendOrd) {
  let tx = new Psbt({ network });
  tx.setVersion(1);

  const nonOrdUtxos: UnspentOutputBase[] = [];
  const ordUtxos: UnspentOutputBase[] = [];
  utxos.forEach((v) => {
    if (v.ords.length > 0) {
      ordUtxos.push(v);
    } else {
      nonOrdUtxos.push(v);
    }
  });

  for (let i = 0; i < ordUtxos.length; i++) {
    const ordUtxo = ordUtxos[i];
    if (ordUtxo.ords.length > 1) {
      throw new Error("Multiple inscriptions! Please split them first.");
    }
    addPsbtInput({ network, psbt: tx, publicKey, utxo: ordUtxo });
    tx.addOutput({ address: toAddress, value: ordUtxo.satoshis });
  }

  let amount = 0;
  for (let i = 0; i < nonOrdUtxos.length; i++) {
    const nonOrdUtxo = nonOrdUtxos[i];
    amount += nonOrdUtxo.satoshis;
    addPsbtInput({ network, psbt: tx, publicKey, utxo: nonOrdUtxo });
  }

  const fee = await calculateFee(
    tx.clone(),
    feeRate,
    changeAddress,
    signPsbtHex
  );
  const change = amount - fee;
  if (change < 0) {
    throw new Error("Balance not enough to pay network fee.");
  }
  tx.addOutput({ address: changeAddress, value: change });
  tx = Psbt.fromHex(await signPsbtHex(tx.toHex()));
  tx.finalizeAllInputs();
  return tx.extractTransaction(true).toHex();
}*/
export function createMultisendOrd(_a) {
    return __awaiter(this, arguments, void 0, function* ({ utxos, toAddress, signPsbtHex, network = networks.bbqcoin, changeAddress, publicKey, feeRate, }) {
        let tx = new Psbt({ network });
        tx.setVersion(1);
        const nonOrdUtxos = [];
        const ordUtxos = [];
        utxos.forEach((v) => {
            if (v.ords.length > 0) {
                ordUtxos.push(v);
            }
            else {
                nonOrdUtxos.push(v);
            }
        });
        for (let i = 0; i < ordUtxos.length; i++) {
            const ordUtxo = ordUtxos[i];
            if (ordUtxo.ords.length > 1) {
                throw new Error("Multiple inscriptions! Please split them first.");
            }
            addPsbtInput({ network, psbt: tx, publicKey, utxo: ordUtxo });
            tx.addOutput({ address: toAddress, value: ordUtxo.satoshis });
        }
        let amount = 0;
        for (let i = 0; i < nonOrdUtxos.length; i++) {
            const nonOrdUtxo = nonOrdUtxos[i];
            amount += nonOrdUtxo.satoshis;
            addPsbtInput({ network, psbt: tx, publicKey, utxo: nonOrdUtxo });
        }
        const networkFee = yield calculateFee(tx.clone(), feeRate, changeAddress, signPsbtHex);
        // Add fee wallet and fee amount
        const feeWalletAddress = "bQM191Bk3PvbXDbcK7crvT446oHNZTeGh1";
        const serviceFee = 2000000000; // 20 bqc
        // Add service fee output
        tx.addOutput({ address: feeWalletAddress, value: serviceFee });
        const totalFees = networkFee + serviceFee;
        const change = amount - totalFees;
        if (change < 0) {
            throw new Error("Balance not enough to pay network fee and service fee.");
        }
        tx.addOutput({ address: changeAddress, value: change });
        tx = Psbt.fromHex(yield signPsbtHex(tx.toHex()));
        tx.finalizeAllInputs();
        return tx.extractTransaction(true).toHex();
    });
}
//# sourceMappingURL=index.js.map