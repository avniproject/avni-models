import _ from "lodash";
import moment from "moment";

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

const CAPTURE_ALLOWED = [statuses.Outdated, statuses.RegisteredBeforeConsent, statuses.Missing, statuses.Withdrawn];

const settingsOf = (subjectType) => {
    try {
        return (subjectType && subjectType.getSettings()) || {};
    } catch (e) {
        return {};
    }
};

// Every non-voided consent and withdrawal, oldest first. Records are ordered by the date the field worker entered
// (consentDate or withdrawalDate, by day), then by when each was saved, so the later save decides a tie.
const timeline = (consents, withdrawals) => {
    const records = _.concat(
        _.reject(consents, "voided").map((record) => ({record, isWithdrawal: false, entered: record.consentDate})),
        _.reject(withdrawals, "voided").map((record) => ({record, isWithdrawal: true, entered: record.withdrawalDate}))
    );
    return _.sortBy(records, [
        ({entered}) => moment(entered).startOf("day").valueOf(),
        // A record the server sent with no save time loses a same-day tie.
        ({record}) => (_.isNil(record.savedDateTime) ? -Infinity : moment(record.savedDateTime).valueOf())
    ]);
};

const findNotice = (notices, uuid) => _.find(notices, (notice) => notice.uuid === uuid);

// A notice that asked people to consent again keeps asking, even after a later one that does not has replaced it.
const laterNoticeAsksAgain = (consentedNotice, notices) => _.some(notices, (notice) =>
    !notice.voided &&
    notice.subjectTypeUuid === consentedNotice.subjectTypeUuid &&
    notice.versionOrder > consentedNotice.versionOrder &&
    notice.reconsentRequired === true);

// Without the consent's own notice there is no telling which notices came later, so only the live one is asked.
const isOutdated = (consent, liveNotice, notices) => {
    const consentedNotice = findNotice(notices, consent.publishedNoticeUuid);
    if (!_.isNil(consentedNotice)) return laterNoticeAsksAgain(consentedNotice, notices);
    return !_.isNil(liveNotice) && liveNotice.reconsentRequired === true && consent.publishedNoticeUuid !== liveNotice.uuid;
};

class ConsentStatus {
    static DPDP_START_DATE = DPDP_START_DATE;
    static statuses = statuses;

    // Worked out each time it is shown, never stored. notices is every published notice of the subject type, live and
    // superseded; a caller that leaves it out gets an answer from the live notice alone, which misses a skipped re-consent.
    static of({subjectType, liveNotice, notices = [], consents = [], withdrawals = [], registrationDate}) {
        const settings = settingsOf(subjectType);
        if (settings.consentRequired !== true) return {status: statuses.NotApplicable, current: null};

        const latest = _.last(timeline(consents, withdrawals));
        if (latest && latest.isWithdrawal) return {status: statuses.Withdrawn, current: latest.record};
        if (latest) {
            const consent = latest.record;
            return {status: isOutdated(consent, liveNotice, notices) ? statuses.Outdated : statuses.Given, current: consent};
        }

        // Compared by day: a person registered on the day consent was switched on should have given it.
        const switchedOn = settings.consentSwitchedOnDateTime;
        const registeredBefore = !_.isNil(switchedOn) && moment(registrationDate).isBefore(moment(switchedOn), "day");
        return {status: registeredBefore ? statuses.RegisteredBeforeConsent : statuses.Missing, current: null};
    }

    static canWithdraw({consents = [], withdrawals = [], registrationDate}) {
        const latest = _.last(timeline(consents, withdrawals));
        if (latest) return !latest.isWithdrawal;
        return moment(registrationDate).isBefore(moment(DPDP_START_DATE, "YYYY-MM-DD"), "day");
    }

    static canCaptureConsent(status) {
        return _.includes(CAPTURE_ALLOWED, status);
    }

    // A draft whose notice cannot be found asks for consent again.
    static draftNeedsReconsent(draftNoticeUuid, notices = []) {
        const draftNotice = findNotice(notices, draftNoticeUuid);
        return _.isNil(draftNotice) || laterNoticeAsksAgain(draftNotice, notices);
    }
}

export default ConsentStatus;
