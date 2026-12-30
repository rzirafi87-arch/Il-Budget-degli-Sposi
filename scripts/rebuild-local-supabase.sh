#!/usr/bin/env bash
set -euo pipefail
database_url="${1:?usage: rebuild-local-supabase.sh DATABASE_URL}"
apply() { psql "$database_url" -v ON_ERROR_STOP=1 -f "$1"; }
apply supabase/baseline/production_pre_branch_25.sql
for migration in \
  20260829153556_consolidate_security_and_indexes.sql \
  20260830074711_global_church_catalog.sql \
  20260830173426_global_location_catalog.sql \
  20260830183545_global_supplier_catalog.sql \
  20260831060846_event_type_capabilities.sql \
  20260831141246_common_catalog_pipeline.sql \
  20260831215937_catalog_reliability_dedup.sql \
  20260901073705_global_catalog_search_geo.sql \
  20260901092223_branch_33_performance_hardening.sql \
  20260902113921_branch_36_event_scoped_appointments.sql \
  20260903092336_branch_38_expense_runtime_alignment.sql \
  20260903092938_branch_38_couple_event_access.sql \
  20260903093116_branch_38_couple_event_access_acl.sql \
  20260908082006_branch_39_production_readiness.sql \
  20260908215725_branch_41_beta_feedback_stabilization.sql \
  20260909032549_branch_41_user_favorites.sql \
  20260909035224_branch_41_guest_snapshot_permissions.sql \
  20260909035816_branch_41_budget_items_spend_type.sql \
  20260909040355_branch_41_budget_snapshot.sql \
  20260909041042_branch_41_budget_snapshot_variable_fix.sql \
  20260909145237_branch_42_catalog_country_codes.sql \
  20260910142454_branch_43_wedding_ux_ceremony_flexibility.sql \
  20260910201047_branch_43_budget_item_origin.sql \
  20260910215159_branch_44_community_catalog_moderation.sql \
  20260910215242_branch_44_submission_column_permissions.sql \
  20260911082451_branch_45_wedding_budget_taxonomy_dedup.sql \
  20260913215351_branch_47_partner_collaboration.sql \
  20260913215459_branch_47_revoke_anonymous_collaboration_access.sql \
  20260914133505_branch_48_partner_lifecycle.sql \
  20260915152249_branch_48_owner_immutability.sql \
  20260915152251_branch_48_safe_event_deletion.sql \
  20260915152254_branch_48_partner_lifecycle.sql \
  20260915152257_branch_48_budget_snapshot_casefold.sql \
  20260915152259_branch_48_subcategory_canonical_identity.sql \
  20260915152301_branch_48_ensure_subcategory_identity.sql \
  20260917102836_branch_51_least_privilege.sql \
  20260921124531_branch_52_event_catalog_snapshots.sql \
  20260921124540_branch_52_location_supplier_associations.sql \
  20260921124552_branch_52_supplier_timeline_appointments.sql \
  20261017092736_branch_53_event_documents.sql \
  20261017093651_branch_53_gift_list_items.sql \
  20261017093734_branch_53_transactional_tables.sql \
  20261017093820_branch_53_atomic_integrity_reimplementation.sql \
  20261017094129_branch_53_delete_remediation.sql \
  20261017094208_branch_53_gift_list_legacy_compatibility.sql \
  20261017094232_branch_53_review_followup.sql \
  20261017094249_branch_53_document_lifecycle_followup.sql \
  20261017094301_branch_53_upload_actor_cleanup_followup.sql \
  20261017094314_branch_53_upload_race_followup.sql \
  20261017094331_branch_53_table_mutation_acl_followup.sql \
  20261017094350_branch_53_late_upload_guard_followup.sql \
  20261017104931_branch_53_document_download_hardening.sql \
  20261123131655_branch_54_first_value_activation.sql \
  20261123131705_branch_57_private_rls_hardening.sql \
  20261123131800_atomic_budget_idea_apply.sql \
  20261123131801_atomic_event_update.sql \
  20261123131802_baptism_family_plans.sql \
  20261123131955_baptism_family_validation.sql \
  20261123131956_baptism_restore_client_rpc_grants.sql \
  20261125100634_baptism_revision_parent_cascade_guard.sql \
  20261125102641_eighteenth_party_plan_revision.sql \
  20261125104656_eighteenth_partial_payments.sql
do
  if [[ "$migration" == "20261017093734_branch_53_transactional_tables.sql" ]]; then
    apply scripts/preflight-branch53-seat-integrity.sql
  fi
  apply "supabase/migrations/$migration"
  # Optional stop point, e.g. the last migration already applied in Production.
  if [[ -n "${REBUILD_STOP_AFTER:-}" && "$migration" == "$REBUILD_STOP_AFTER" ]]; then
    break
  fi
done
