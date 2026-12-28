import {assert} from "chai";
import SubjectType from "../../src/SubjectType";
import ConsentStatus from "../../src/consent/ConsentStatus";

const S = ConsentStatus.statuses;
const day = (y, m, d, h = 0, min = 0) => new Date(y, m - 1, d, h, min);

const SWITCHED_ON = day(2026, 11, 20, 10);
const subjectType = (settings = {consentRequired: true, consentSwitchedOnDateTime: SWITCHED_ON.toISOString()}) => {
    const st = SubjectType.create("Person");
    st.settings = settings === null ? null : JSON.stringify(settings);
    return st;
};

const v1 = {uuid: "notice-v1", subjectTypeUuid: "st", versionOrder: 1, reconsentRequired: false};
const v2Reconsent = {uuid: "notice-v2", subjectTypeUuid: "st", versionOrder: 2, reconsentRequired: true};
const v2NoReconsent = {uuid: "notice-v2", subjectTypeUuid: "st", versionOrder: 2, reconsentRequired: false};
const v3NoReconsent = {uuid: "notice-v3", subjectTypeUuid: "st", versionOrder: 3, reconsentRequired: false};

const consent = (uuid, consentDate, savedDateTime, publishedNoticeUuid = v1.uuid, voided = false) =>
    ({uuid, consentDate, savedDateTime, publishedNoticeUuid, voided});
const withdrawal = (uuid, withdrawalDate, savedDateTime, consentUuid = null, voided = false) =>
    ({uuid, withdrawalDate, savedDateTime, consentUuid, voided});

const statusOf = ({st = subjectType(), liveNotice = v1, notices, consents = [], withdrawals = [], registrationDate = day(2026, 12, 1)}) =>
    ConsentStatus.of({subjectType: st, liveNotice, notices, consents, withdrawals, registrationDate});

describe("ConsentStatus.of", () => {
    it("is Not applicable when consent is off for the subject type", () => {
        const result = statusOf({st: subjectType({consentRequired: false}), consents: [consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9))]});
        assert.equal(result.status, S.NotApplicable);
        assert.isNull(result.current);
    });

    it("is Given for one consent on the live notice", () => {
        const c1 = consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9));
        const result = statusOf({consents: [c1]});
        assert.equal(result.status, S.Given);
        assert.equal(result.current.uuid, "c1");
    });

    it("is Outdated for a consent on an older notice when the live notice asks people to consent again", () => {
        const c1 = consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9), v1.uuid);
        const result = statusOf({liveNotice: v2Reconsent, consents: [c1]});
        assert.equal(result.status, S.Outdated);
        assert.equal(result.current.uuid, "c1");
    });

    it("is Given for a consent on an older notice when the live notice needs no new consent", () => {
        const c1 = consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9), v1.uuid);
        assert.equal(statusOf({liveNotice: v2NoReconsent, consents: [c1]}).status, S.Given);
    });

    it("is Registered before consent with no consent, for a person registered before consent was switched on", () => {
        assert.equal(statusOf({registrationDate: day(2026, 11, 19)}).status, S.RegisteredBeforeConsent);
    });

    it("is Missing with no consent, for a person registered after consent was switched on", () => {
        assert.equal(statusOf({registrationDate: day(2026, 11, 21)}).status, S.Missing);
    });

    it("is Withdrawn for a withdrawal dated after the consent", () => {
        const result = statusOf({
            consents: [consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9))],
            withdrawals: [withdrawal("w1", day(2026, 12, 3), day(2026, 12, 3, 9), "c1")]
        });
        assert.equal(result.status, S.Withdrawn);
        assert.equal(result.current.uuid, "w1");
    });

    it("is Withdrawn for a paper consent dated 1 Dec but entered on 9 Dec, and a withdrawal dated 5 Dec", () => {
        const result = statusOf({
            consents: [consent("c1", day(2026, 12, 1), day(2026, 12, 9, 11))],
            withdrawals: [withdrawal("w1", day(2026, 12, 5), day(2026, 12, 5, 9), "c1")]
        });
        assert.equal(result.status, S.Withdrawn);
    });

    it("is Given for two consents with the same consent date from two phones, and the current one is the one saved later", () => {
        const later = consent("later", day(2026, 12, 1), day(2026, 12, 1, 15));
        const earlier = consent("earlier", day(2026, 12, 1), day(2026, 12, 1, 9));
        const result = statusOf({consents: [later, earlier]});
        assert.equal(result.status, S.Given);
        assert.equal(result.current.uuid, "later");
    });

    it("is Given for a withdrawal dated 5 Dec from one phone and a consent dated 6 Dec from another", () => {
        const result = statusOf({
            consents: [consent("c2", day(2026, 12, 6), day(2026, 12, 6, 9))],
            withdrawals: [withdrawal("w1", day(2026, 12, 5), day(2026, 12, 7, 9), "c1")]
        });
        assert.equal(result.status, S.Given);
        assert.equal(result.current.uuid, "c2");
    });

    it("is Withdrawn for a direct withdrawal with no consent, for a person registered before 13 May 2027", () => {
        const result = statusOf({registrationDate: day(2026, 11, 1), withdrawals: [withdrawal("w1", day(2026, 12, 5), day(2026, 12, 5, 9))]});
        assert.equal(result.status, S.Withdrawn);
    });

    it("is Given for a direct withdrawal followed by a consent dated after it", () => {
        const result = statusOf({
            registrationDate: day(2026, 11, 1),
            withdrawals: [withdrawal("w1", day(2026, 12, 5), day(2026, 12, 5, 9))],
            consents: [consent("c1", day(2026, 12, 8), day(2026, 12, 8, 9))]
        });
        assert.equal(result.status, S.Given);
    });

    it("orders a consent and a withdrawal with the same entered date by when each was saved", () => {
        const c1 = consent("c1", day(2026, 12, 5, 18), day(2026, 12, 5, 9));
        const w1 = withdrawal("w1", day(2026, 12, 5, 8), day(2026, 12, 5, 10), "c1");
        assert.equal(statusOf({consents: [c1], withdrawals: [w1]}).status, S.Withdrawn);
        const w2 = withdrawal("w2", day(2026, 12, 5, 20), day(2026, 12, 5, 8), "c1");
        assert.equal(statusOf({consents: [c1], withdrawals: [w2]}).status, S.Given);
    });

    it("leaves out voided consents and withdrawals", () => {
        const voidedConsent = consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9), v1.uuid, true);
        assert.equal(statusOf({consents: [voidedConsent]}).status, S.Missing);
        const c2 = consent("c2", day(2026, 12, 1), day(2026, 12, 1, 9));
        const voidedWithdrawal = withdrawal("w1", day(2026, 12, 3), day(2026, 12, 3, 9), "c2", true);
        assert.equal(statusOf({consents: [c2], withdrawals: [voidedWithdrawal]}).status, S.Given);
    });

    it("is Missing for a person registered on the day consent was switched on", () => {
        assert.equal(statusOf({registrationDate: day(2026, 11, 20)}).status, S.Missing);
    });

    it("is Missing when consent is on but the switch-on date is absent", () => {
        assert.equal(statusOf({st: subjectType({consentRequired: true}), registrationDate: day(2020, 1, 1)}).status, S.Missing);
    });

    it("is Not applicable when the subject type has no settings", () => {
        assert.equal(statusOf({st: subjectType(null)}).status, S.NotApplicable);
    });

    it("is Given for a consent when no notice is live", () => {
        assert.equal(statusOf({liveNotice: null, consents: [consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9))]}).status, S.Given);
    });
});

describe("ConsentStatus.of with every published notice", () => {
    const on = (noticeUuid) => [consent("c1", day(2026, 12, 1), day(2026, 12, 1, 9), noticeUuid)];

    it("stays Outdated when a notice that asks people to consent again was replaced by one that does not", () => {
        const result = statusOf({liveNotice: v3NoReconsent, notices: [v1, v2Reconsent, v3NoReconsent], consents: on(v1.uuid)});
        assert.equal(result.status, S.Outdated);
        assert.equal(result.current.uuid, "c1");
    });

    it("is Given for a consent on the notice that asked for it, or on any later one", () => {
        const notices = [v1, v2Reconsent, v3NoReconsent];
        assert.equal(statusOf({liveNotice: v3NoReconsent, notices, consents: on(v2Reconsent.uuid)}).status, S.Given);
        assert.equal(statusOf({liveNotice: v3NoReconsent, notices, consents: on(v3NoReconsent.uuid)}).status, S.Given);
    });

    it("is Given when no later notice asks people to consent again", () => {
        assert.equal(statusOf({liveNotice: v3NoReconsent, notices: [v1, v2NoReconsent, v3NoReconsent], consents: on(v1.uuid)}).status, S.Given);
    });

    it("leaves out voided notices and notices of another subject type", () => {
        const voided = {...v2Reconsent, voided: true};
        const otherType = {...v2Reconsent, uuid: "other-v2", subjectTypeUuid: "other"};
        assert.equal(statusOf({liveNotice: v3NoReconsent, notices: [v1, voided, otherType, v3NoReconsent], consents: on(v1.uuid)}).status, S.Given);
    });

    it("falls back to the live notice when the consent's own notice is not among the notices", () => {
        assert.equal(statusOf({liveNotice: v2Reconsent, notices: [v2Reconsent], consents: on("unknown")}).status, S.Outdated);
        assert.equal(statusOf({liveNotice: v2Reconsent, notices: [], consents: on(null)}).status, S.Outdated);
        assert.equal(statusOf({liveNotice: v2NoReconsent, notices: [v2NoReconsent], consents: on("unknown")}).status, S.Given);
    });

    it("stays Withdrawn whatever the later notices ask", () => {
        const withdrawals = [withdrawal("w1", day(2026, 12, 3), day(2026, 12, 3, 9), "c1")];
        assert.equal(statusOf({liveNotice: v3NoReconsent, notices: [v1, v2Reconsent, v3NoReconsent], consents: on(v1.uuid), withdrawals}).status, S.Withdrawn);
    });
});

describe("ConsentStatus.canWithdraw", () => {
    it("allows a withdrawal for a person registered on 12 May 2027 with no consent and no withdrawal", () => {
        assert.isTrue(ConsentStatus.canWithdraw({consents: [], withdrawals: [], registrationDate: day(2027, 5, 12)}));
    });

    it("does not allow it for a person registered on 13 May 2027 with no consent", () => {
        assert.isFalse(ConsentStatus.canWithdraw({consents: [], withdrawals: [], registrationDate: day(2027, 5, 13)}));
    });

    it("does not allow it when a direct withdrawal is already recorded", () => {
        assert.isFalse(ConsentStatus.canWithdraw({consents: [], withdrawals: [withdrawal("w1", day(2027, 1, 5), day(2027, 1, 5, 9))], registrationDate: day(2026, 1, 1)}));
    });

    it("does not allow it when the latest record is already a withdrawal", () => {
        assert.isFalse(ConsentStatus.canWithdraw({
            consents: [consent("c1", day(2027, 1, 1), day(2027, 1, 1, 9))],
            withdrawals: [withdrawal("w1", day(2027, 1, 5), day(2027, 1, 5, 9), "c1")],
            registrationDate: day(2027, 6, 1)
        }));
    });

    it("allows it when the latest record is a consent", () => {
        assert.isTrue(ConsentStatus.canWithdraw({
            consents: [consent("c2", day(2027, 1, 8), day(2027, 1, 8, 9))],
            withdrawals: [withdrawal("w1", day(2027, 1, 5), day(2027, 1, 5, 9), "c1")],
            registrationDate: day(2027, 6, 1)
        }));
    });
});

describe("ConsentStatus.canCaptureConsent", () => {
    [S.Outdated, S.RegisteredBeforeConsent, S.Missing, S.Withdrawn].forEach((status) =>
        it(`is allowed when the status is ${status}`, () => assert.isTrue(ConsentStatus.canCaptureConsent(status))));
    [S.Given, S.NotApplicable].forEach((status) =>
        it(`is not allowed when the status is ${status}`, () => assert.isFalse(ConsentStatus.canCaptureConsent(status))));
});

describe("ConsentStatus.draftNeedsReconsent", () => {
    it("needs consent again when a notice published after the draft's notice asks for it", () => {
        assert.isTrue(ConsentStatus.draftNeedsReconsent(v1.uuid, [v1, v2Reconsent, v3NoReconsent]));
    });

    it("does not when every later notice needs no new consent", () => {
        assert.isFalse(ConsentStatus.draftNeedsReconsent(v1.uuid, [v1, v2NoReconsent, v3NoReconsent]));
    });

    it("does not when there is no later notice", () => {
        assert.isFalse(ConsentStatus.draftNeedsReconsent(v1.uuid, [v1]));
    });

    it("needs consent again when the draft's notice is not among the notices", () => {
        assert.isTrue(ConsentStatus.draftNeedsReconsent("unknown", [v1]));
    });

    it("looks only at notices of the draft notice's subject type", () => {
        const otherType = {uuid: "other-v2", subjectTypeUuid: "other", versionOrder: 2, reconsentRequired: true};
        assert.isFalse(ConsentStatus.draftNeedsReconsent(v1.uuid, [v1, otherType]));
    });
});
