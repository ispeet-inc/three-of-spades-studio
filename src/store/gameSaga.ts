import type { BiddingState } from "@/types/game";
import type { Task } from "redux-saga";
import { TIMINGS } from "@/utils/constants";
import {
  all,
  call,
  cancel,
  cancelled,
  delay,
  fork,
  put,
  race,
  select,
  take,
  takeEvery,
} from "redux-saga/effects";
import {
  gameStageTransition,
  passBid,
  placeBid,
  playCard,
  setStage,
  startBiddingRound,
  updateBidTimer,
} from "./gameSlice";
import { GameStages, type GameStage } from "./gameStages";
import {
  selectBiddingStateRaw,
  selectIsTrickComplete,
  selectStage,
} from "./selectors";

// Add this function to handle saga errors
function handleSagaError(error: any, context: string) {
  console.error(`Saga error in ${context}:`, error);

  // Add error recovery logic here
  // For now, just log the error
}

// Watch for trick completion and automatically transition to CARDS_DISPLAY
function* watchTrickCompletion(): Generator<any, void, any> {
  console.log("Saga: watchTrickCompletion started");
  yield takeEvery(playCard.type, function* handleTrickCompletion(): Generator<
    any,
    void,
    any
  > {
    try {
      const isTrickComplete: boolean = yield select(selectIsTrickComplete);
      const stage: GameStage = yield select(selectStage);

      if (isTrickComplete && stage === GameStages.PLAYING) {
        yield put(gameStageTransition(GameStages.CARDS_DISPLAY));
        yield delay(TIMINGS.trickDisplayMs);
        yield put(gameStageTransition(GameStages.TRICK_COMPLETE));
      }
    } catch (error) {
      yield call(handleSagaError, error, "handleTrickCompletion");
    }
  });
}

// --- Bidding Timer Saga ---
function* biddingTimerSaga(): Generator<any, void, any> {
  console.log("Saga: biddingTimerSaga started");
  try {
    while (true) {
      // Get current bidding state using selectors
      const biddingState: BiddingState = yield select(selectBiddingStateRaw);
      const stage: GameStage = yield select(selectStage);
      if (
        stage !== GameStages.BIDDING ||
        !biddingState.biddingActive ||
        biddingState.bidWinner !== null
      )
        break;
      if (biddingState.bidTimer > 0) {
        yield delay(TIMINGS.biddingTimerStepMs);
        yield put(updateBidTimer(biddingState.bidTimer - 1));
      } else {
        // Timer ran out, auto-pass for current bidder
        yield put(passBid({ playerIndex: biddingState.currentBidder }));
        break;
      }
    }
  } finally {
    if (yield cancelled()) {
      console.log("Saga: biddingTimerSaga cancelled");
    }
  }
}

// Run one countdown, stopping it if the game leaves the bidding stage
function* runBiddingTimer(): Generator<any, void, any> {
  // todo - need to update dependency on setStage here.
  yield race({
    timer: call(biddingTimerSaga),
    cancel: take(
      (action: any) =>
        action.type === setStage.type && action.payload !== GameStages.BIDDING
    ),
  });
}

// Watch for bidding round start or bidder change to restart timer
function* watchBiddingTimerTriggers(): Generator<any, void, any> {
  console.log("Saga: watchBiddingTimerTriggers started");
  let timer: Task | undefined;
  let lastProgress: string | undefined;
  while (true) {
    const action = yield take([
      startBiddingRound.type,
      placeBid.type,
      passBid.type,
    ]);
    // An accepted bid raises the price and an accepted pass adds a passed
    // player. If neither changed, the reducer ignored the action, so the
    // running countdown must be left alone.
    const { currentBid, passedPlayers }: BiddingState = yield select(
      selectBiddingStateRaw
    );
    const progress = `${currentBid}:${passedPlayers.length}`;
    if (action.type !== startBiddingRound.type && progress === lastProgress) {
      continue;
    }
    lastProgress = progress;
    // Also replaces the countdown that just dispatched its own auto-pass
    if (timer) yield cancel(timer);
    timer = yield fork(runBiddingTimer);
  }
}

export default function* gameSaga(): Generator<any, void, any> {
  yield all([watchBiddingTimerTriggers(), watchTrickCompletion()]);
}
