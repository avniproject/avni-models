import {assert} from "chai";
import Individual from "../../src/Individual";
import Consent from "../../src/consent/Consent";
import ConsentWithdrawal from "../../src/consent/ConsentWithdrawal";
import PublishedConsentNotice from "../../src/consent/PublishedConsentNotice";

const person = Individual.createEmptyInstance();
const entityService = {
    findByKey: (key, value, schemaName) => (schemaName === Individual.schema.name && value === person.uuid ? person : undefined)
};
const link = (uuid) => ({href: uuid});

describe("Consent records from and to the server", () => {
    it("reads a consent, finding its person from the individualUUID link", () => {
        const consent = Consent.fromResource({
            uuid: "c1", publishedNoticeUuid: "n1", noticeLanguage: "en", consentDate: "2026-12-01",
            savedDateTime: "2026-12-01T09:30:00.000Z", signer: "SELF", source: "app", voided: false,
            _links: {individualUUID: link(person.uuid)}
        }, entityService);
        assert.equal(consent.individual.uuid, person.uuid);
        assert.equal(consent.publishedNoticeUuid, "n1");
        assert.equal(consent.signer, "SELF");
        assert.instanceOf(consent.consentDate, Date);
        assert.instanceOf(consent.savedDateTime, Date);
    });

    it("reads the notice uuid from a link when it is not a plain field", () => {
        const consent = Consent.fromResource({
            uuid: "c1", consentDate: "2026-12-01", savedDateTime: "2026-12-01T09:30:00.000Z",
            _links: {individualUUID: link(person.uuid), publishedNoticeUuid: link("n1")}
        }, entityService);
        assert.equal(consent.publishedNoticeUuid, "n1");
    });

    it("treats a missing voided as not voided", () => {
        const consent = Consent.fromResource({uuid: "c1", consentDate: "2026-12-01", savedDateTime: "2026-12-01T09:30:00.000Z",
            _links: {individualUUID: link(person.uuid)}}, entityService);
        assert.isFalse(consent.voided);
    });

    it("reads a direct withdrawal, with no consent and no notice", () => {
        const withdrawal = ConsentWithdrawal.fromResource({
            uuid: "w1", withdrawalDate: "2026-12-05", savedDateTime: "2026-12-05T09:30:00.000Z", requestedBy: "SELF",
            _links: {individualUUID: link(person.uuid)}
        }, entityService);
        assert.equal(withdrawal.individual.uuid, person.uuid);
        assert.isUndefined(withdrawal.consentUuid);
        assert.isUndefined(withdrawal.publishedNoticeUuid);
        assert.isFalse(withdrawal.voided);
    });

    it("sends a consent with its person, its dates and its answers", () => {
        const consent = new Consent();
        consent.uuid = "c1";
        consent.individual = person;
        consent.publishedNoticeUuid = "n1";
        consent.consentDate = new Date(2026, 11, 1);
        consent.savedDateTime = new Date(2026, 11, 1, 9, 30);
        consent.observations = [];
        consent.voided = false;
        const resource = consent.toResource;
        assert.equal(resource.individualUUID, person.uuid);
        assert.equal(resource.publishedNoticeUuid, "n1");
        assert.equal(resource.consentDate, "2026-12-01");
        assert.isString(resource.savedDateTime);
        assert.deepEqual(resource.observations, []);
    });

    it("sends a withdrawal with its consent", () => {
        const withdrawal = new ConsentWithdrawal();
        withdrawal.uuid = "w1";
        withdrawal.individual = person;
        withdrawal.consentUuid = "c1";
        withdrawal.withdrawalDate = new Date(2026, 11, 5);
        withdrawal.savedDateTime = new Date(2026, 11, 5, 9, 30);
        withdrawal.observations = [];
        withdrawal.voided = false;
        const resource = withdrawal.toResource;
        assert.equal(resource.individualUUID, person.uuid);
        assert.equal(resource.consentUuid, "c1");
        assert.equal(resource.withdrawalDate, "2026-12-05");
    });

    it("reads a published notice, its subject type from the subjectTypeUUID link", () => {
        const notice = PublishedConsentNotice.fromResource({
            uuid: "n1", versionLabel: "v1", versionOrder: 1, status: "live", reconsentRequired: true,
            publishedDateTime: "2026-12-01T09:30:00.000Z", documents: JSON.stringify({en: {sections: [], withdrawalSections: [], hash: "h"}}),
            completeLanguages: ["en"], _links: {subjectTypeUUID: link("st1")}
        });
        assert.equal(notice.subjectTypeUuid, "st1");
        assert.equal(notice.versionOrder, 1);
        assert.isTrue(notice.reconsentRequired);
        assert.isTrue(notice.isLive());
        assert.deepEqual(notice.completeLanguages, ["en"]);
        assert.equal(notice.getDocuments().en.hash, "h");
        assert.isFalse(notice.voided);
    });
});
