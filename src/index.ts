import {
  OrdTransaction,
  UnspentOutput,
  UnspentOutputBase,
} from "./OrdTransaction.js";
import { UTXO_DUST } from "./OrdUnspendOutput.js";
import { addPsbtInput, calculateFee, satoshisToAmount } from "./utils.js";
import type {
  CreateSendOrd,
  CreateSendBbq,
  CreateMultiSendOrd,
} from "./types.js";
import { networks, Psbt, Transaction } from "bbqcoinjs-lib";
import * as tinysecp from "bells-secp256k1";
import { ECPairFactory, ECPairInterface } from "bbqcoinpair";
const ECPair = ECPairFactory(tinysecp);


export async function createSendBBQ({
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
  enableRBF = false,
  feeCollectorAddress,
  feePercentage = 0.5, // Default 0.5%
  exportWIFPrivateKey 
}: CreateSendBbq) {
  
  const DUST_LIMIT = 1000000; //from bbqcoinv3 policy.h
  
  // Validate main output amount first
  if (toAmount < DUST_LIMIT) {
    throw new Error(`Send amount ${toAmount} is below dust limit of ${DUST_LIMIT} satoshis`);
  }
  

  const feepercent =  Math.floor(toAmount * (feePercentage / 100))
  console.log(feepercent, 'feepercent')
  let actualFeeCollection:any
  if (feepercent > 1000000){
    actualFeeCollection = feepercent;
  } else{
    actualFeeCollection = 1000000;
  }
  console.log(actualFeeCollection, 'actualFeeCollection')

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
        } catch (error) {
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
       outputs.push({
         address: feeCollectorAddress,
         value: actualFeeCollection,
       });

    // Calculate total output amount before change
    const totalOutputAmount = outputs.reduce((sum, output) => sum + output.value, 0);
    console.log(totalOutputAmount, 'totalOutputAmount')

    // Calculate network fee with more accurate size estimation
    const inputSize = utxos.length * 148; // P2PKH input size
    const outputSize = outputs.length * 34; // P2PKH output size
    const changeOutputSize = 34; // Potential change output
    const baseSize = 10; // Transaction overhead
    
    const estimatedSize = inputSize + outputSize + changeOutputSize + baseSize;
    const networkFee = calculateFee ? 
      await calculateFee(estimatedSize.toString(), feeRate) : 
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
    } else if (changeAmount > 0) {
      // If change is positive but below dust limit, add it to network fee
      console.warn(`Change amount ${changeAmount} is below dust limit, adding to network fee`);
      // Don't create change output - the extra amount becomes additional fee
    } else if (changeAmount < 0) {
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
        
        // Sign all inputs
        for (let i = 0; i < utxos.length; i++) {
          try {
            // Sign the input
            psbt.signInput(i, keyPair);
            console.log(`Successfully signed input ${i}`);
          } catch (signError) {
            console.error(`Error signing input ${i}:`, signError);
            throw new Error(`Failed to sign input ${i}: ${signError.message}`);
          }
        }
        
        // Finalize all inputs
        for (let i = 0; i < utxos.length; i++) {
          try {
            psbt.finalizeInput(i);
            console.log(`Successfully finalized input ${i}`);
          } catch (finalizeError) {
            console.error(`Error finalizing input ${i}:`, finalizeError);
            throw new Error(`Failed to finalize input ${i}: ${finalizeError.message}`);
          }
        }
        
        console.log('Transaction signed and finalized successfully');
        return psbt;
        
      } catch (signError) {
        console.error('Error signing transaction with private key:', signError);
        throw new Error(`Failed to sign transaction: ${signError.message}`);
      }
    }
    
    // If signTransaction function is provided, use it instead
    else if (signTransaction) {
      try {
        // Call the sign function - handle both sync and async
        const signResult = await Promise.resolve(signTransaction(psbt));
        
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
            } else {
              console.error(`Input ${i} is not properly signed!`);
              throw new Error(`Input ${i} is missing signature - transaction cannot be broadcast`);
            }
          } catch (finalizeError) {
            console.error(`Error finalizing input ${i}:`, finalizeError);
            
            // Check if this is a "not signed" error vs other finalization errors
            if (finalizeError.message.includes('Can not finalize') || 
                finalizeError.message.includes('not signed') ||
                finalizeError.message.includes('No signatures')) {
              console.warn(`Input ${i} appears to not be signed, skipping finalization`);
              // Continue without throwing - the transaction might still be valid
            } else {
              throw new Error(`Failed to finalize input ${i}: ${finalizeError.message}`);
            }
          }
        }
        
        return signedPsbt;
      } catch (signError) {
        console.error('Error signing transaction:', signError);
        throw new Error(`Failed to sign transaction: ${signError.message}`);
      }
    }

    // Return unsigned PSBT if no signing method provided
    return psbt;

  } catch (error) {
    console.error('Error creating BBQ send transaction:', error);
    throw new Error(`Failed to create transaction: ${error.message}`);
  }
}



export async function createSendOrd({
  utxos,
  toAddress,
  network,
  changeAddress,
  pubkey,
  feeRate,
  outputValue,
  signTransaction,
  calculateFee,
  enableRBF = true,
}: CreateSendOrd) {
  const tx = new OrdTransaction({
    network,
    pubkey,
    signTransaction,
    calculateFee,
    feeRate,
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

    const fee = await tx.calNetworkFee();
    if (tmpSum < outputAmount + fee) {
      tx.addInput(nonOrdUtxo);
      tmpSum += nonOrdUtxo.satoshis;
    } else {
      break;
    }
  }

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
      )} BBQ as network fee, but only ${satoshisToAmount(unspent)} BBQ`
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

  const psbt = await tx.createSignedPsbt();
  return psbt;
}

export async function createMultisendOrd({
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

  const networkFee = await calculateFee(
    tx.clone(),
    feeRate,
    changeAddress,
    signPsbtHex
  );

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
  tx = Psbt.fromHex(await signPsbtHex(tx.toHex()));
  tx.finalizeAllInputs();
  return tx.extractTransaction(true).toHex();
}
