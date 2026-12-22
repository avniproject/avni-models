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

// A person's consent to one published notice. Records are never replaced: a later consent or withdrawal decides the status (ConsentStatus).
class Consent extends BaseEntity {
    static schema = {
        name: SchemaNames.Consent,
        primaryKey: "uuid",
        properties: {
            uuid: "string",
            individual: {type: "object", objectType: "Individual"},
            publishedNoticeUuid: "string",
            noticeLanguage: {type: "string", optional: true},
            consentDate: "date",
            signer: {type: "string", optional: true},
            guardianName: {type: "string", optional: true},
            guardianRelationship: {type: "string", optional: true},
            guardianPhone: {type: "string", optional: true},
            guardianIdentifiedBy: {type: "string", optional: true},
            guardianIdentifiedByNote: {type: "string", optional: true},
            guardianshipBasis: {type: "string", optional: true},
            reviewFlagged: {type: "bool", optional: true},
            fieldWorkerConfirmed: {type: "bool", optional: true},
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

    get signer() {
        return this.that.signer;
    }

    set signer(x) {
        this.that.signer = x;
    }

    get guardianName() {
        return this.that.guardianName;
    }

    set guardianName(x) {
        this.that.guardianName = x;
    }

    get guardianRelationship() {
        return this.that.guardianRelationship;
    }

    set guardianRelationship(x) {
        this.that.guardianRelationship = x;
    }

    get guardianPhone() {
        return this.that.guardianPhone;
    }

    set guardianPhone(x) {
        this.that.guardianPhone = x;
    }

    get guardianIdentifiedBy() {
        return this.that.guardianIdentifiedBy;
    }

    set guardianIdentifiedBy(x) {
        this.that.guardianIdentifiedBy = x;
    }

    get guardianIdentifiedByNote() {
        return this.that.guardianIdentifiedByNote;
    }

    set guardianIdentifiedByNote(x) {
        this.that.guardianIdentifiedByNote = x;
    }

    get guardianshipBasis() {
        return this.that.guardianshipBasis;
    }

    set guardianshipBasis(x) {
        this.that.guardianshipBasis = x;
    }

    get reviewFlagged() {
        return this.that.reviewFlagged;
    }

    set reviewFlagged(x) {
        this.that.reviewFlagged = x;
    }

    get fieldWorkerConfirmed() {
        return this.that.fieldWorkerConfirmed;
    }

    set fieldWorkerConfirmed(x) {
        this.that.fieldWorkerConfirmed = x;
    }

    get source() {
        return this.that.source;
    }

    set source(x) {
        this.that.source = x;
    }

    get consentDate() {
        return this.that.consentDate;
    }

    set consentDate(x) {
        this.that.consentDate = x;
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
        const resource = _.pick(this, ["uuid", "publishedNoticeUuid", "noticeLanguage", "signer", "guardianName", "guardianRelationship", "guardianPhone", "guardianIdentifiedBy", "guardianIdentifiedByNote", "guardianshipBasis", "reviewFlagged", "fieldWorkerConfirmed", "source", "voided"]);
        resource.individualUUID = this.individual.uuid;
        resource.consentDate = moment(this.consentDate).format("YYYY-MM-DD");
        resource.savedDateTime = _.isNil(this.savedDateTime) ? null : moment(this.savedDateTime).format();
        resource.observations = _.map(this.observations, "toResource");
        return resource;
    }

    static fromResource(resource, entityService) {
        const record = General.assignFields(resource, new Consent(),
            ["uuid", "noticeLanguage", "signer", "guardianName", "guardianRelationship", "guardianPhone", "guardianIdentifiedBy", "guardianIdentifiedByNote", "guardianshipBasis", "reviewFlagged", "fieldWorkerConfirmed", "source"],
            ["savedDateTime"],
            ["observations"],
            entityService);
        record.publishedNoticeUuid = _.isNil(resource.publishedNoticeUuid) ? ResourceUtil.getUUIDFor(resource, "publishedNoticeUuid") : resource.publishedNoticeUuid;
        // A date with no time: read as that calendar day on the phone, so it does not move a day west of UTC.
        record.consentDate = _.isNil(resource.consentDate) ? null : moment(resource.consentDate, "YYYY-MM-DD").toDate();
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
        const copy = new Consent();
        copy.uuid = this.uuid;
        copy.individual = this.individual;
        copy.publishedNoticeUuid = this.publishedNoticeUuid;
        copy.noticeLanguage = this.noticeLanguage;
        copy.signer = this.signer;
        copy.guardianName = this.guardianName;
        copy.guardianRelationship = this.guardianRelationship;
        copy.guardianPhone = this.guardianPhone;
        copy.guardianIdentifiedBy = this.guardianIdentifiedBy;
        copy.guardianIdentifiedByNote = this.guardianIdentifiedByNote;
        copy.guardianshipBasis = this.guardianshipBasis;
        copy.reviewFlagged = this.reviewFlagged;
        copy.fieldWorkerConfirmed = this.fieldWorkerConfirmed;
        copy.source = this.source;
        copy.consentDate = this.consentDate;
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

export default Consent;
