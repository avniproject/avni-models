import {assert} from "chai";
import Privilege from "../../src/Privilege";
import Form from "../../src/application/Form";
import SubjectType from "../../src/SubjectType";
import ConsentStatus, {DPDP_START_DATE} from "../../src/consent/ConsentStatus";

describe("Consent names shared by both apps", () => {
    it("names the Edit consent notice privilege", () => {
        assert.equal(Privilege.PrivilegeType.EditConsentNotice, "EditConsentNotice");
    });

    it("names the two consent form types", () => {
        assert.equal(Form.formTypes.Consent, "Consent");
        assert.equal(Form.formTypes.ConsentWithdrawal, "ConsentWithdrawal");
    });

    it("names the subject type consent settings", () => {
        assert.equal(SubjectType.settingKeys.consentRequired, "consentRequired");
        assert.equal(SubjectType.settingKeys.consentSwitchedOnDateTime, "consentSwitchedOnDateTime");
    });

    it("defines the date the law starts to apply once", () => {
        assert.equal(DPDP_START_DATE, "2027-05-13");
        assert.equal(ConsentStatus.DPDP_START_DATE, DPDP_START_DATE);
    });

    it("names every consent status", () => {
        assert.deepEqual(Object.values(ConsentStatus.statuses),
            ["NotApplicable", "Given", "Outdated", "RegisteredBeforeConsent", "Missing", "Withdrawn"]);
    });
});
