import {assert} from "chai";
import DraftSubject from "../src/draft/DraftSubject";
import SubjectType from "../src/SubjectType";
import EntityMappingConfig from "../src/Schema";

const subject = () => ({
    uuid: "s1",
    subjectType: SubjectType.create("Distribution"),
    firstName: "D-1",
    registrationDate: new Date(),
    observations: []
});

describe("DraftSubject group membership", () => {
    it("keeps the group, role, start date and relation of a registration started from Add Member", () => {
        const startDate = new Date(2026, 11, 1);
        const draft = DraftSubject.create(subject());
        draft.setGroupMembership({groupSubjectUUID: "village", groupRoleUUID: "role", membershipStartDate: startDate, relationUUID: "son", headOfHouseholdUUID: "head"});

        assert.isTrue(draft.hasGroupMembership());
        assert.equal(draft.that.groupSubjectUUID, "village");
        assert.equal(draft.that.groupRoleUUID, "role");
        assert.equal(draft.that.membershipStartDate, startDate);
        assert.equal(draft.that.relationUUID, "son");
        assert.equal(draft.that.headOfHouseholdUUID, "head");
    });

    it("has no group membership for a subject registered on its own", () => {
        assert.isFalse(DraftSubject.create(subject()).hasGroupMembership());
    });

    it("keeps the groups chosen in the form, and clears them when there are none", () => {
        const draft = DraftSubject.create(subject());
        assert.deepEqual(draft.getGroupAffiliations(), []);
        const chosen = [{conceptUUID: "related-village", groupSubjectUUID: "village", groupRoleUUID: "role", membershipStartDate: "2026-12-01T00:00:00.000Z"}];
        draft.setGroupAffiliations(chosen);
        assert.deepEqual(draft.getGroupAffiliations(), chosen);
        draft.setGroupAffiliations([]);
        assert.isNull(draft.groupAffiliations);
    });

    it("adds only optional fields, so drafts saved by an older version still open", () => {
        ["groupSubjectUUID", "groupRoleUUID", "membershipStartDate", "relationUUID", "headOfHouseholdUUID", "groupAffiliations"].forEach((field) =>
            assert.isTrue(DraftSubject.schema.properties[field].optional, field));
    });

    it("moves the phone database past the version the 19.0 line uses", () => {
        assert.isAbove(EntityMappingConfig.getInstance().getSchemaVersion(), 223);
    });
});
