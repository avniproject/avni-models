import BaseEntity from "../BaseEntity";
import General from "../utility/General";
import ResourceUtil from "../utility/ResourceUtil";
import SchemaNames from "../SchemaNames";
import _ from "lodash";

// A notice version as published for a subject type. Reference data: the phone only reads it.
// Drafts and the notice's building elements never reach the phone, so they have no model.
class PublishedConsentNotice extends BaseEntity {
    static schema = {
        name: SchemaNames.PublishedConsentNotice,
        primaryKey: "uuid",
        properties: {
            uuid: "string",
            subjectTypeUuid: {type: "string", optional: true},
            versionLabel: {type: "string", optional: true},
            versionOrder: {type: "int", optional: true},
            status: {type: "string", optional: true},
            reconsentRequired: {type: "bool", default: false},
            publishedDateTime: {type: "date", optional: true},
            documents: {type: "string", optional: true},
            completeLanguages: {type: "list", objectType: "string"},
            voided: {type: "bool", default: false},
        },
    };

    static status = {
        live: "live",
        superseded: "superseded",
    };

    constructor(that = null) {
        super(that);
    }

    get subjectTypeUuid() {
        return this.that.subjectTypeUuid;
    }

    set subjectTypeUuid(x) {
        this.that.subjectTypeUuid = x;
    }

    get versionLabel() {
        return this.that.versionLabel;
    }

    set versionLabel(x) {
        this.that.versionLabel = x;
    }

    get versionOrder() {
        return this.that.versionOrder;
    }

    set versionOrder(x) {
        this.that.versionOrder = x;
    }

    get status() {
        return this.that.status;
    }

    set status(x) {
        this.that.status = x;
    }

    get reconsentRequired() {
        return this.that.reconsentRequired;
    }

    set reconsentRequired(x) {
        this.that.reconsentRequired = x;
    }

    get publishedDateTime() {
        return this.that.publishedDateTime;
    }

    set publishedDateTime(x) {
        this.that.publishedDateTime = x;
    }

    get documents() {
        return this.that.documents;
    }

    set documents(x) {
        this.that.documents = x;
    }

    get completeLanguages() {
        return this.that.completeLanguages;
    }

    set completeLanguages(x) {
        this.that.completeLanguages = x;
    }

    get voided() {
        return this.that.voided;
    }

    set voided(x) {
        this.that.voided = x;
    }

    isLive() {
        return this.status === PublishedConsentNotice.status.live;
    }

    // Language code → {sections, withdrawalSections, hash}.
    getDocuments() {
        return _.isEmpty(this.documents) ? {} : JSON.parse(this.documents);
    }

    static fromResource(resource) {
        const notice = General.assignFields(resource, new PublishedConsentNotice(),
            ["uuid", "versionLabel", "versionOrder", "status"],
            ["publishedDateTime"]);
        notice.subjectTypeUuid = ResourceUtil.getUUIDFor(resource, "subjectTypeUUID") || resource.subjectTypeUUID || resource.subjectTypeUuid;
        notice.reconsentRequired = resource.reconsentRequired === true;
        notice.voided = resource.voided === true;
        notice.documents = _.isNil(resource.documents) || _.isString(resource.documents) ? resource.documents : JSON.stringify(resource.documents);
        notice.completeLanguages = resource.completeLanguages || [];
        return notice;
    }
}

export default PublishedConsentNotice;
