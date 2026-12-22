import {assert} from "chai";
import EntityFactory from "../EntityFactory";
import TestObservationFactory from "../ref/TestObservationFactory";
import Concept from "../../src/Concept";
import MultipleCodedValues from "../../src/observation/MultipleCodedValues";
import Individual from "../../src/Individual";
import Consent from "../../src/consent/Consent";
import ConsentWithdrawal from "../../src/consent/ConsentWithdrawal";

const imageConcept = () => EntityFactory.createConcept("Consent photo", Concept.dataType.Image, "photo-concept");
const photoObservation = (fileName) => TestObservationFactory.create({concept: imageConcept(), valueJSON: new MultipleCodedValues([fileName])});
const answerOf = (record) => record.observations[0].valueJSON.answer[0];

const audit = (record) => {
    record.createdBy = "fw";
    record.createdByUUID = "fw-uuid";
    record.lastModifiedBy = "fw2";
    record.lastModifiedByUUID = "fw2-uuid";
};

const aConsent = () => {
    const consent = new Consent();
    consent.uuid = "consent-1";
    consent.individual = Individual.createEmptyInstance();
    consent.publishedNoticeUuid = "notice-1";
    consent.noticeLanguage = "hi_IN";
    consent.consentDate = new Date(2026, 11, 1);
    consent.signer = "PARENT_OR_GUARDIAN_OF_MINOR";
    consent.guardianName = "Asha";
    consent.guardianRelationship = "Mother";
    consent.guardianPhone = "9999999999";
    consent.guardianIdentifiedBy = "ID_SEEN";
    consent.guardianIdentifiedByNote = "Aadhaar";
    consent.guardianshipBasis = "NO_FORMAL_ORDER";
    consent.reviewFlagged = false;
    consent.fieldWorkerConfirmed = true;
    consent.observations = [photoObservation("local-photo.jpg")];
    consent.savedDateTime = new Date(2026, 11, 1, 9, 30);
    consent.source = "app";
    consent.voided = false;
    audit(consent);
    return consent;
};

const aWithdrawal = () => {
    const withdrawal = new ConsentWithdrawal();
    withdrawal.uuid = "withdrawal-1";
    withdrawal.individual = Individual.createEmptyInstance();
    withdrawal.consentUuid = "consent-1";
    withdrawal.publishedNoticeUuid = "notice-1";
    withdrawal.noticeLanguage = "en";
    withdrawal.withdrawalDate = new Date(2026, 11, 5);
    withdrawal.requestedBy = "SELF";
    withdrawal.method = "IN_PERSON";
    withdrawal.reason = "Moving away";
    withdrawal.observations = [photoObservation("local-photo.jpg")];
    withdrawal.savedDateTime = new Date(2026, 11, 5, 9, 30);
    withdrawal.source = "app";
    withdrawal.voided = false;
    audit(withdrawal);
    return withdrawal;
};

const consentFields = ["uuid", "publishedNoticeUuid", "noticeLanguage", "consentDate", "signer", "guardianName", "guardianRelationship",
    "guardianPhone", "guardianIdentifiedBy", "guardianIdentifiedByNote", "guardianshipBasis", "reviewFlagged", "fieldWorkerConfirmed",
    "savedDateTime", "source", "voided", "createdBy", "createdByUUID", "lastModifiedBy", "lastModifiedByUUID"];
const withdrawalFields = ["uuid", "consentUuid", "publishedNoticeUuid", "noticeLanguage", "withdrawalDate", "requestedBy", "method",
    "reason", "savedDateTime", "source", "voided", "createdBy", "createdByUUID", "lastModifiedBy", "lastModifiedByUUID"];

[["Consent", aConsent, consentFields], ["ConsentWithdrawal", aWithdrawal, withdrawalFields]].forEach(([name, make, fields]) => {
    describe(`${name} copied for editing`, () => {
        it("carries every field", () => {
            const original = make();
            const copy = original.cloneForEdit();
            fields.forEach((field) => assert.deepEqual(copy[field], original[field], field));
            assert.equal(copy.individual.uuid, original.individual.uuid);
            assert.equal(answerOf(copy), "local-photo.jpg");
        });

        it("lists its photo for upload", () => {
            const media = make().findMediaObservations();
            assert.equal(media.length, 1);
            assert.equal(media[0].concept.uuid, "photo-concept");
        });

        it("swaps the uploaded link into the copy and leaves the original unchanged", () => {
            const original = make();
            const copy = original.cloneForEdit();
            const replaced = copy.replaceMediaObservation("local-photo.jpg", "https://media/stored.jpg", "photo-concept");
            assert.isTrue(replaced);
            assert.equal(answerOf(copy), "https://media/stored.jpg");
            assert.equal(answerOf(original), "local-photo.jpg");
        });
    });
});
