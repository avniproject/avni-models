import {assert} from "chai";
import moment from "moment";
import Individual from "../../src/Individual";
import SubjectType from "../../src/SubjectType";
import Consent from "../../src/consent/Consent";
import ConsentWithdrawal from "../../src/consent/ConsentWithdrawal";
import PublishedConsentNotice from "../../src/consent/PublishedConsentNotice";
import ConsentStatus from "../../src/consent/ConsentStatus";

// What the server may send that the phone must survive. A record the phone cannot store comes back on every sync,
// so a failure here stops that phone syncing for good.
const person = Individual.createEmptyInstance();
const entityService = {findByKey: (key, value) => (value === person.uuid ? person : undefined)};
const links = {_links: {individualUUID: {href: person.uuid}}};
const S = ConsentStatus.statuses;

describe("Consent records the server sends without every field", () => {
    it("stores a consent and a withdrawal with no save time", () => {
        assert.deepEqual(Consent.schema.properties.savedDateTime, {type: "date", optional: true});
        assert.deepEqual(ConsentWithdrawal.schema.properties.savedDateTime, {type: "date", optional: true});
        const consent = Consent.fromResource({uuid: "c1", consentDate: "2026-12-01", ...links}, entityService);
        assert.isNull(consent.savedDateTime);
    });

    it("lets a record with a save time win a same-day tie against one without", () => {
        const subjectType = SubjectType.create("Person");
        subjectType.settings = JSON.stringify({consentRequired: true, consentSwitchedOnDateTime: new Date(2026, 0, 1).toISOString()});
        const consentNoSaveTime = {uuid: "c1", consentDate: new Date(2026, 11, 5), savedDateTime: null};
        const withdrawalSaved = {uuid: "w1", withdrawalDate: new Date(2026, 11, 5), savedDateTime: new Date(2026, 11, 5, 9)};
        const of = (consents, withdrawals) => ConsentStatus.of({subjectType, liveNotice: null, consents, withdrawals, registrationDate: new Date(2026, 5, 1)}).status;
        assert.equal(of([consentNoSaveTime], [withdrawalSaved]), S.Withdrawn);
        const consentSaved = {uuid: "c2", consentDate: new Date(2026, 11, 5), savedDateTime: new Date(2026, 11, 5, 9)};
        const withdrawalNoSaveTime = {uuid: "w2", withdrawalDate: new Date(2026, 11, 5), savedDateTime: null};
        assert.equal(of([consentSaved], [withdrawalNoSaveTime]), S.Given);
    });

    it("reads a date-only field as that calendar day in any time zone, and sends the same day back", () => {
        const consent = Consent.fromResource({uuid: "c1", consentDate: "2026-12-01", savedDateTime: "2026-12-01T09:30:00.000Z", ...links}, entityService);
        assert.equal(moment(consent.consentDate).format("YYYY-MM-DD"), "2026-12-01");
        consent.observations = [];
        assert.equal(consent.toResource.consentDate, "2026-12-01");
        const withdrawal = ConsentWithdrawal.fromResource({uuid: "w1", withdrawalDate: "2026-12-05", ...links}, entityService);
        assert.equal(moment(withdrawal.withdrawalDate).format("YYYY-MM-DD"), "2026-12-05");
    });
});

describe("Published notices the server sends without every field", () => {
    it("stores a notice whose subject type, order or status is missing", () => {
        const props = PublishedConsentNotice.schema.properties;
        assert.deepEqual(props.subjectTypeUuid, {type: "string", optional: true});
        assert.deepEqual(props.versionOrder, {type: "int", optional: true});
        assert.deepEqual(props.status, {type: "string", optional: true});
    });

    it("reads the subject type from a plain field when there is no link", () => {
        const notice = PublishedConsentNotice.fromResource({uuid: "n1", versionOrder: 1, status: "live", subjectTypeUUID: "st1"});
        assert.equal(notice.subjectTypeUuid, "st1");
    });

    it("leaves a voided notice out of the draft rule", () => {
        const v1 = {uuid: "n1", subjectTypeUuid: "st", versionOrder: 1, reconsentRequired: false};
        const voidedV2 = {uuid: "n2", subjectTypeUuid: "st", versionOrder: 2, reconsentRequired: true, voided: true};
        assert.isFalse(ConsentStatus.draftNeedsReconsent("n1", [v1, voidedV2]));
    });
});
