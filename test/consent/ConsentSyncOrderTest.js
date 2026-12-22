import {assert} from "chai";
import _ from "lodash";
import EntityMetaData from "../../src/EntityMetaData";
import EntityMappingConfig from "../../src/Schema";
import Privilege from "../../src/Privilege";
import * as AvniModels from "../../src/index";

// avni-client reverses model() both to pull and to upload, so an entry lower in the list goes first.
describe("Consent sync settings", () => {
    const names = () => EntityMetaData.model().map((entry) => entry.entityName);
    const indexOf = (name) => names().indexOf(name);
    const entry = (name) => EntityMetaData.findByName(name);

    it("sends and takes the person first, then their consents, then their withdrawals", () => {
        assert.isAbove(indexOf("Consent"), -1);
        assert.isBelow(indexOf("ConsentWithdrawal"), indexOf("Consent"));
        assert.isBelow(indexOf("Consent"), indexOf("Individual"));
    });

    it("downloads published notices after subject types", () => {
        assert.isAbove(indexOf("PublishedConsentNotice"), -1);
        assert.isBelow(indexOf("PublishedConsentNotice"), indexOf("SubjectType"));
        assert.equal(entry("PublishedConsentNotice").type, "reference");
        assert.equal(entry("PublishedConsentNotice").resourceName, "publishedConsentNotice");
        assert.equal(entry("PublishedConsentNotice").resourceSearchFilterURL, "lastModified");
    });

    ["Individual", "Consent", "ConsentWithdrawal"].forEach((name) =>
        it(`checks ${name} for access by its subject type, against View subject`, () => {
            const metaData = entry(name);
            assert.equal(metaData.type, "tx");
            assert.equal(metaData.privilegeParam, "subjectTypeUuid");
            assert.equal(metaData.privilegeEntity, Privilege.privilegeEntityType.subject);
            assert.equal(metaData.privilegeName, Privilege.privilegeName.viewSubject);
        }));

    it("attaches consents and withdrawals to the person", () => {
        assert.equal(entry("Consent").parent.entityName, "Individual");
        assert.equal(entry("ConsentWithdrawal").parent.entityName, "Individual");
        assert.equal(entry("Consent").resourceName, "consent");
        assert.equal(entry("ConsentWithdrawal").resourceName, "consentWithdrawal");
    });

    it("stores the three records in a new database version", () => {
        const config = EntityMappingConfig.getInstance().getRealmConfig();
        assert.equal(config.schemaVersion, 223);
        const schemaNames = config.schema.map((schema) => schema.name);
        ["PublishedConsentNotice", "Consent", "ConsentWithdrawal"].forEach((name) => assert.include(schemaNames, name));
    });

    it("makes the records and the status rule available to both apps by name", () => {
        ["PublishedConsentNotice", "Consent", "ConsentWithdrawal", "ConsentStatus"].forEach((name) =>
            assert.isFunction(AvniModels[name], name));
    });
});
