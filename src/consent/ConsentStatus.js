// The date the DPDP Act's consent duties start to apply. Every consent rule reads it from here.
export const DPDP_START_DATE = '2027-05-13';

const statuses = {
    NotApplicable: "NotApplicable",
    Given: "Given",
    Outdated: "Outdated",
    RegisteredBeforeConsent: "RegisteredBeforeConsent",
    Missing: "Missing",
    Withdrawn: "Withdrawn",
};

class ConsentStatus {
    static DPDP_START_DATE = DPDP_START_DATE;
    static statuses = statuses;
}

export default ConsentStatus;
