import type { Hex } from 'viem';

export const ZERO_ADDRESS: Hex = '0x0000000000000000000000000000000000000000';

export type BridgeValidationError =
  | 'NOT_CONNECTED'
  | 'NO_TOKEN_SELECTED'
  | 'INVALID_AMOUNT'
  | 'INSUFFICIENT_BALANCE'
  | 'INSUFFICIENT_GAS'
  | 'SAME_CHAIN'
  | 'INVALID_DESTINATION';

export type BridgeStep = 'idle' | 'approving' | 'bridging' | 'success' | 'error';

// Machine-readable reason for a bridge failure the UI can explain instead of
// showing its generic copy -- same role as ClaimErrorCode.
export type BridgeErrorCode = 'INSUFFICIENT_GAS';

export type BridgeExecutionError = {
  message: string;
  txHash?: Hex;
  code?: BridgeErrorCode;
  // The wallet's native balance (wei) on the source chain, re-read after the
  // failure. Undefined when that read failed. Set for any non-rejection
  // failure, not only INSUFFICIENT_GAS.
  nativeGasBalance?: bigint;
};

export interface BridgeExecutionState {
  isExecuting: boolean;
  currentStep: BridgeStep;
  approvalTxHash?: Hex;
  bridgeTxHash?: Hex;
  error?: BridgeExecutionError;
}

export interface BridgeCtaState {
  disabled: boolean;
  label: string;
  action: 'connect' | 'bridge' | 'loading';
}
