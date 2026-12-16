import type { StepState } from '@/app/components/bridge/bridgeTransactionModal/bridgeStep';
import type { AppChain } from '@/app/types/appMode';
import type { BridgeExecutionState, BridgeStep as BridgeStepType } from '@/app/types/bridge';

import { getBridgeGasFailureMessage } from '@/app/utils/gas';

export type BridgeTransactionModalMode = 'pending' | 'success' | 'error';

export type BridgeTransactionModalContent = {
  mode: BridgeTransactionModalMode;
  headline: string;
  subheadline: string;
  showLoader: boolean;
  shouldAlternateHeadline: boolean;
  approveStepState: StepState;
  bridgeStepState: StepState;
  // Set only for an INSUFFICIENT_GAS failure on a source chain that declares
  // a nativeBridgeURL: where to get more of its gas token. The modal renders
  // it as a "Get more through its native bridge" link after `subheadline`.
  nativeBridgeUrl?: string;
};

export type BridgeTransactionModalContext = {
  tokenSymbol: string;
  amount: string;
  fromChainName: string;
  toChainName: string;
  // The source chain, to explain an INSUFFICIENT_GAS failure (its gas token
  // and native bridge). Without it that failure keeps the generic copy.
  fromChain?: Pick<AppChain, 'name' | 'gasToken' | 'nativeCurrency' | 'nativeBridgeURL'>;
};

const getStepState = (
  step: 'approve' | 'bridge',
  currentStep: BridgeStepType,
  hasApprovalTx: boolean,
  hasBridgeTx: boolean
): StepState => {
  if (step === 'approve') {
    if (currentStep === 'approving') return 'pending';
    if (currentStep === 'error' && hasApprovalTx && !hasBridgeTx) return 'error';
    if (hasApprovalTx) return 'success';
    return 'idle';
  }
  if (currentStep === 'bridging') return 'pending';
  if (currentStep === 'success') return 'success';
  if (currentStep === 'error' && hasBridgeTx) return 'error';
  return 'idle';
};

const formatErrorMessage = (message?: string): string => {
  if (!message) return 'Something went wrong. Please try again.';
  const normalized = message.toLowerCase();
  if (normalized.includes('user rejected') || normalized.includes('rejected the request')) {
    return 'You rejected the request.';
  }
  return 'Something went wrong. Please try again.';
};

export const resolveBridgeTransactionModalContent = (
  state: BridgeExecutionState,
  context: BridgeTransactionModalContext
): BridgeTransactionModalContent => {
  const { tokenSymbol, amount, fromChainName, toChainName, fromChain } = context;
  const { currentStep, isExecuting, approvalTxHash, bridgeTxHash, error } = state;

  const hasApprovalTx = Boolean(approvalTxHash);
  const hasBridgeTx = Boolean(bridgeTxHash);
  const hasSubmittedTx = hasApprovalTx || hasBridgeTx;

  const approveStepState = getStepState('approve', currentStep, hasApprovalTx, hasBridgeTx);
  const bridgeStepState = getStepState('bridge', currentStep, hasApprovalTx, hasBridgeTx);

  if (currentStep === 'success') {
    return {
      mode: 'success',
      headline: 'Transaction successful',
      subheadline: 'Your assets are on the way.',
      showLoader: false,
      shouldAlternateHeadline: false,
      approveStepState,
      bridgeStepState
    };
  }

  if (currentStep === 'error' && error?.code === 'INSUFFICIENT_GAS' && fromChain) {
    return {
      mode: 'error',
      headline: 'Not enough gas',
      subheadline: `${getBridgeGasFailureMessage(fromChain, error.nativeGasBalance)}.`,
      showLoader: false,
      shouldAlternateHeadline: false,
      approveStepState,
      bridgeStepState,
      nativeBridgeUrl: fromChain.nativeBridgeURL
    };
  }

  if (currentStep === 'error') {
    return {
      mode: 'error',
      headline: 'Transaction failed',
      subheadline: formatErrorMessage(error?.message),
      showLoader: false,
      shouldAlternateHeadline: false,
      approveStepState,
      bridgeStepState
    };
  }

  const bridgingDescription = `Bridging ${amount} ${tokenSymbol} from ${fromChainName} to ${toChainName}.`;
  const isAwaitingConfirmation = isExecuting && hasSubmittedTx;

  if (currentStep === 'approving') {
    return {
      mode: 'pending',
      headline: `Approve ${tokenSymbol}`,
      subheadline: bridgingDescription,
      showLoader: true,
      shouldAlternateHeadline: isAwaitingConfirmation,
      approveStepState,
      bridgeStepState
    };
  }

  if (currentStep === 'bridging') {
    return {
      mode: 'pending',
      headline: 'Bridging assets',
      subheadline: bridgingDescription,
      showLoader: true,
      shouldAlternateHeadline: isAwaitingConfirmation,
      approveStepState,
      bridgeStepState
    };
  }

  return {
    mode: 'pending',
    headline: 'Confirm in wallet',
    subheadline: bridgingDescription,
    showLoader: true,
    shouldAlternateHeadline: false,
    approveStepState,
    bridgeStepState
  };
};
