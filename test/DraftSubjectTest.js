import {assert} from "chai";
import Individual from "../src/Individual";
import DraftSubject from "../src/draft/DraftSubject";

describe("DraftSubject consent taken so far", () => {
    const consentSoFar = {
        publishedNoticeUuid: "notice-1",
        noticeLanguage: "hi_IN",
        signer: "PARENT_OR_GUARDIAN_OF_MINOR",
        guardianName: "Asha",
        guardianRelationship: "Mother",
        guardianPhone: "9999999999",
        guardianIdentifiedBy: "ID_SEEN",
        guardianIdentifiedByNote: "Aadhaar",
        guardianshipBasis: "NO_FORMAL_ORDER",
        fieldWorkerConfirmed: true,
        consentDate: "2026-12-01",
        observations: [{conceptUUID: "photo-concept", value: "local-photo.jpg"}]
    };

    it("returns the whole consent when the draft is opened again", () => {
        const draft = DraftSubject.create(Individual.createEmptyInstance(), null, consentSoFar);
        assert.deepEqual(draft.getConsentDraft(), consentSoFar);
    });

    it("holds no consent when none was taken", () => {
        const draft = DraftSubject.create(Individual.createEmptyInstance(), "3");
        assert.isNull(draft.getConsentDraft());
        assert.equal(draft.totalMembers, "3");
    });

    it("stores the consent as an optional string in the draft's schema", () => {
        assert.deepEqual(DraftSubject.schema.properties.consentDraft, {type: "string", optional: true});
    });
});
