import BaseEntity from "../BaseEntity";
import General from "../utility/General";
import ResourceUtil from "../utility/ResourceUtil";
import Individual from "../Individual";
import Observation from "../Observation";
import ObservationsHolder from "../ObservationsHolder";
import SchemaNames from "../SchemaNames";
import {findMediaObservations} from "../Media";
import {AuditFields, mapAuditFields} from "../utility/AuditUtil";
import _ from "lodash";
import moment from "moment";

// A person's withdrawal of consent. consentUuid is empty for a direct withdrawal; publishedNoticeUuid and noticeLanguage are empty when the phone had no notice.
class ConsentWithdrawal extends BaseEntity {
    static schema = {
        name: SchemaNames.ConsentWithdrawal,
        primaryKey: "uuid",
        properties: {
            uuid: "string",
            individual: {type: "object", objectType: "Individual"},
            consentUuid: {type: "string", optional: true},
            publishedNoticeUuid: {type: "string", optional: true},
            noticeLanguage: {type: "string", optional: true},
            withdrawalDate: "date",
            requestedBy: {type: "string", optional: true},
            method: {type: "string", optional: true},
            reason: {type: "string", optional: true},
            observations: {type: "list", objectType: "Observation"},
            savedDateTime: {type: "date", optional: true},
            source: {type: "string", optional: true},
            voided: {type: "bool", default: false},
            ...AuditFields
        },
    };

    constructor(that = null) {
        super(that);
    }

    get uuid() {
        return this.that.uuid;
    }

    set uuid(x) {
        this.that.uuid = x;
    }

    get individual() {
        return this.toEntity("individual", Individual);
    }

    set individual(x) {
        this.that.individual = this.fromObject(x);
    }

    get consentUuid() {
        return this.that.consentUuid;
    }

    set consentUuid(x) {
        this.that.consentUuid = x;
    }

    get publishedNoticeUuid() {
        return this.that.publishedNoticeUuid;
    }

    set publishedNoticeUuid(x) {
        this.that.publishedNoticeUuid = x;
    }

    get noticeLanguage() {
        return this.that.noticeLanguage;
    }

    set noticeLanguage(x) {
        this.that.noticeLanguage = x;
    }

    get requestedBy() {
        return this.that.requestedBy;
    }

    set requestedBy(x) {
        this.that.requestedBy = x;
    }

    get method() {
        return this.that.method;
    }

    set method(x) {
        this.that.method = x;
    }

    get reason() {
        return this.that.reason;
    }

    set reason(x) {
        this.that.reason = x;
    }

    get source() {
        return this.that.source;
    }

    set source(x) {
        this.that.source = x;
    }

    get withdrawalDate() {
        return this.that.withdrawalDate;
    }

    set withdrawalDate(x) {
        this.that.withdrawalDate = x;
    }

    get savedDateTime() {
        return this.that.savedDateTime;
    }

    set savedDateTime(x) {
        this.that.savedDateTime = x;
    }

    get observations() {
        return this.toEntityList("observations", Observation);
    }

    set observations(x) {
        this.that.observations = this.fromEntityList(x);
    }

    get voided() {
        return this.that.voided;
    }

    set voided(x) {
        this.that.voided = x;
    }

    get createdBy() {
        return this.that.createdBy;
    }

    set createdBy(x) {
        this.that.createdBy = x;
    }

    get createdByUUID() {
        return this.that.createdByUUID;
    }

    set createdByUUID(x) {
        this.that.createdByUUID = x;
    }

    get lastModifiedBy() {
        return this.that.lastModifiedBy;
    }

    set lastModifiedBy(x) {
        this.that.lastModifiedBy = x;
    }

    get lastModifiedByUUID() {
        return this.that.lastModifiedByUUID;
    }

    set lastModifiedByUUID(x) {
        this.that.lastModifiedByUUID = x;
    }

    get toResource() {
        const resource = _.pick(this, ["uuid", "consentUuid", "publishedNoticeUuid", "noticeLanguage", "requestedBy", "method", "reason", "source", "voided"]);
        resource.individualUUID = this.individual.uuid;
        resource.withdrawalDate = moment(this.withdrawalDate).format("YYYY-MM-DD");
        resource.savedDateTime = _.isNil(this.savedDateTime) ? null : moment(this.savedDateTime).format();
        resource.observations = _.map(this.observations, "toResource");
        return resource;
    }

    static fromResource(resource, entityService) {
        const record = General.assignFields(resource, new ConsentWithdrawal(),
            ["uuid", "noticeLanguage", "requestedBy", "method", "reason", "source"],
            ["savedDateTime"],
            ["observations"],
            entityService);
        record.consentUuid = _.isNil(resource.consentUuid) ? ResourceUtil.getUUIDFor(resource, "consentUuid") : resource.consentUuid;
        record.publishedNoticeUuid = _.isNil(resource.publishedNoticeUuid) ? ResourceUtil.getUUIDFor(resource, "publishedNoticeUuid") : resource.publishedNoticeUuid;
        // A date with no time: read as that calendar day on the phone, so it does not move a day west of UTC.
        record.withdrawalDate = _.isNil(resource.withdrawalDate) ? null : moment(resource.withdrawalDate, "YYYY-MM-DD").toDate();
        // A non-optional bool: an undefined write would stop the sync.
        record.voided = resource.voided === true;
        record.individual = entityService.findByKey(
            "uuid",
            ResourceUtil.getUUIDFor(resource, "individualUUID"),
            Individual.schema.name
        );
        mapAuditFields(record, resource);
        return record;
    }

    // After a media upload the phone loads the record, copies it and writes the stored link into the copy.
    cloneForEdit() {
        const copy = new ConsentWithdrawal();
        copy.uuid = this.uuid;
        copy.individual = this.individual;
        copy.consentUuid = this.consentUuid;
        copy.publishedNoticeUuid = this.publishedNoticeUuid;
        copy.noticeLanguage = this.noticeLanguage;
        copy.requestedBy = this.requestedBy;
        copy.method = this.method;
        copy.reason = this.reason;
        copy.source = this.source;
        copy.withdrawalDate = this.withdrawalDate;
        copy.savedDateTime = this.savedDateTime;
        copy.voided = this.voided;
        copy.createdBy = this.createdBy;
        copy.createdByUUID = this.createdByUUID;
        copy.lastModifiedBy = this.lastModifiedBy;
        copy.lastModifiedByUUID = this.lastModifiedByUUID;
        copy.observations = ObservationsHolder.clone(this.observations);
        return copy;
    }

    findMediaObservations() {
        return findMediaObservations(this.observations);
    }

    replaceMediaObservation(originalValue, newValue, conceptUUID) {
        return new ObservationsHolder(this.observations).replaceMediaObservation(originalValue, newValue, conceptUUID);
    }
}

export default ConsentWithdrawal;
