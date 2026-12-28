import type { Scenario } from '../types/scenario';
import { claimNotOnFile } from './scenarios/claimNotOnFile';
import { pr31PatientNotIdentified } from './scenarios/pr31PatientNotIdentified';
import { oa133ClaimInProcess } from './scenarios/oa133ClaimInProcess';
import { pr2627CoverageDates } from './scenarios/pr2627CoverageDates';
import { co29TimelyFilingExpired } from './scenarios/co29TimelyFilingExpired';
import { providerOutOfNetwork242 } from './scenarios/242ProviderOutOfNetwork';
import { additionalInfoRequired } from './scenarios/additionalInfoRequired';
import { co22OtherPayerPrimary } from './scenarios/co22OtherPayerPrimary';
import { co23PrimaryPaidMax } from './scenarios/co23PrimaryPaidMax';
import { co50MedicallyNotNecessary } from './scenarios/co50MedicallyNotNecessary';
import { co11DxInconsistentWithPx } from './scenarios/co11DxInconsistentWithPx';
import { missingInvalidCodes } from './scenarios/missingInvalidCodes';
import { co119MaxBenefitExhausted } from './scenarios/co119MaxBenefitExhausted';
import { co288MissingReferral } from './scenarios/co288MissingReferral';
import { co197PriorAuth } from './scenarios/co197PriorAuth';
import { co18B20DuplicateClaim } from './scenarios/co18B20DuplicateClaim';
import { co96NonCoveredCharges } from './scenarios/co96NonCoveredCharges';
import { co97BundledInclusive } from './scenarios/co97BundledInclusive';
import { globalToSurgery } from './scenarios/globalToSurgery';
import { pr1Deductible } from './scenarios/pr1Deductible';
import { oa88Offset } from './scenarios/oa88Offset';
import { co24Capitation } from './scenarios/co24Capitation';
import { paidToPatient100 } from './scenarios/paidToPatient100';
import { paidToProvider } from './scenarios/paidToProvider';

export const SEED_SCENARIOS: Scenario[] = [
  claimNotOnFile,
  pr31PatientNotIdentified,
  oa133ClaimInProcess,
  pr2627CoverageDates,
  co29TimelyFilingExpired,
  providerOutOfNetwork242,
  additionalInfoRequired,
  co22OtherPayerPrimary,
  co23PrimaryPaidMax,
  co50MedicallyNotNecessary,
  co11DxInconsistentWithPx,
  missingInvalidCodes,
  co119MaxBenefitExhausted,
  co288MissingReferral,
  co197PriorAuth,
  co18B20DuplicateClaim,
  co96NonCoveredCharges,
  co97BundledInclusive,
  globalToSurgery,
  pr1Deductible,
  oa88Offset,
  co24Capitation,
  paidToPatient100,
  paidToProvider,
];
