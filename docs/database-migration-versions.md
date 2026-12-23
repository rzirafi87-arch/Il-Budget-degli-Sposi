# Migration versions aligned with Production

On 23 Dec 2026 every file in `supabase/migrations` was renamed so its version
prefix equals the version recorded in Production
(`supabase_migrations.schema_migrations`, project `vsguhivizuneylqhygfk`).
The Supabase GitHub integration compares versions only: with identical sets it
has nothing to apply and no remote version is unknown locally.

Checks done read-only against Production before the change:

- Same 60 versions locally and in Production, none missing on either side.
- Content of each renamed file equals the recorded statements after removing
  comments, blank lines and whitespace, except where noted below.
- `branch_38_couple_event_access` and `branch_47_partner_collaboration` on main
  already contained the follow-ups that Production recorded separately
  (`20260903093116`, `20260913215459`); those are now also separate files with
  the exact recorded text (idempotent grants/revokes).
- `20260914133505_branch_48_partner_lifecycle` is the first version applied in
  Production, superseded the next day by `20260915152254`; exact recorded text.
- `20260909040355_branch_41_budget_snapshot`: main keeps the corrected body
  (equal to the follow-up `20260909041042`); final state is identical.
- The five migrations applied on 23 Nov 2026 (`20261123131800`..`131956`) come
  from commit e29e4c9; two keep an explicit `begin;`/`commit;` wrapper.

Old file name -> new file name:

| Old | New |
| --- | --- |
| `20260829110059_consolidate_security_and_indexes` | `20260829153556_consolidate_security_and_indexes` |
| `20260829190000_global_church_catalog` | `20260830074711_global_church_catalog` |
| `20260830100000_global_location_catalog` | `20260830173426_global_location_catalog` |
| `20260830200000_global_supplier_catalog` | `20260830183545_global_supplier_catalog` |
| `20260831001000_event_type_capabilities` | `20260831060846_event_type_capabilities` |
| `20260831064351_common_catalog_pipeline` | `20260831141246_common_catalog_pipeline` |
| `20260831214214_catalog_reliability_dedup` | `20260831215937_catalog_reliability_dedup` |
| `20260831233000_global_catalog_search_geo` | `20260901073705_global_catalog_search_geo` |
| `20260901091423_branch_33_performance_hardening` | `20260901092223_branch_33_performance_hardening` |
| `20260902112923_branch_36_event_scoped_appointments` | `20260902113921_branch_36_event_scoped_appointments` |
| `20260903111500_branch_38_expense_runtime_alignment` | `20260903092336_branch_38_expense_runtime_alignment` |
| `20260903113000_branch_38_couple_event_access` | `20260903092938_branch_38_couple_event_access` |
| `20260908090000_branch_39_production_readiness` | `20260908082006_branch_39_production_readiness` |
| `20260908213000_branch_41_beta_feedback_stabilization` | `20260908215725_branch_41_beta_feedback_stabilization` |
| `20260909033000_branch_41_user_favorites` | `20260909032549_branch_41_user_favorites` |
| `20260909035000_branch_41_guest_snapshot_permissions` | `20260909035224_branch_41_guest_snapshot_permissions` |
| `20260909040500_branch_41_budget_items_spend_type` | `20260909035816_branch_41_budget_items_spend_type` |
| `20260909042500_branch_41_budget_snapshot` | `20260909040355_branch_41_budget_snapshot` |
| `20260909044000_branch_41_budget_snapshot_variable_fix` | `20260909041042_branch_41_budget_snapshot_variable_fix` |
| `20260909144000_branch_42_catalog_country_codes` | `20260909145237_branch_42_catalog_country_codes` |
| `20260910140052_branch_43_wedding_ux_ceremony_flexibility` | `20260910142454_branch_43_wedding_ux_ceremony_flexibility` |
| `20260910203000_branch_43_budget_item_origin` | `20260910201047_branch_43_budget_item_origin` |
| `20260911090000_branch_44_community_catalog_moderation` | `20260910215159_branch_44_community_catalog_moderation` |
| `20260911100000_branch_44_submission_column_permissions` | `20260910215242_branch_44_submission_column_permissions` |
| `20260911080649_branch_45_wedding_budget_taxonomy_dedup` | `20260911082451_branch_45_wedding_budget_taxonomy_dedup` |
| `20260913132811_branch_47_partner_collaboration` | `20260913215351_branch_47_partner_collaboration` |
| `20260914110000_branch_48_owner_immutability` | `20260915152249_branch_48_owner_immutability` |
| `20260914114238_branch_48_safe_event_deletion` | `20260915152251_branch_48_safe_event_deletion` |
| `20260914150000_branch_48_partner_lifecycle` | `20260915152254_branch_48_partner_lifecycle` |
| `20260915114500_branch_48_budget_snapshot_casefold` | `20260915152257_branch_48_budget_snapshot_casefold` |
| `20260915130000_branch_48_subcategory_canonical_identity` | `20260915152259_branch_48_subcategory_canonical_identity` |
| `20260915133000_branch_48_ensure_subcategory_identity` | `20260915152301_branch_48_ensure_subcategory_identity` |
| `20260916193000_branch_51_least_privilege` | `20260917102836_branch_51_least_privilege` |
| `20260919161056_branch_52_event_catalog_snapshots` | `20260921124531_branch_52_event_catalog_snapshots` |
| `20260919200457_branch_52_location_supplier_associations` | `20260921124540_branch_52_location_supplier_associations` |
| `20260920072942_branch_52_supplier_timeline_appointments` | `20260921124552_branch_52_supplier_timeline_appointments` |
| `20260922190000_branch_53_event_documents` | `20261017092736_branch_53_event_documents` |
| `20260922204756_branch_53_gift_list_items` | `20261017093651_branch_53_gift_list_items` |
| `20260922210136_branch_53_transactional_tables` | `20261017093734_branch_53_transactional_tables` |
| `20260927134918_branch_53_atomic_integrity_reimplementation` | `20261017093820_branch_53_atomic_integrity_reimplementation` |
| `20260928131021_branch_53_delete_remediation` | `20261017094129_branch_53_delete_remediation` |
| `20261001081905_branch_53_gift_list_legacy_compatibility` | `20261017094208_branch_53_gift_list_legacy_compatibility` |
| `20261004090526_branch_53_review_followup` | `20261017094232_branch_53_review_followup` |
| `20261004092439_branch_53_document_lifecycle_followup` | `20261017094249_branch_53_document_lifecycle_followup` |
| `20261004094408_branch_53_upload_actor_cleanup_followup` | `20261017094301_branch_53_upload_actor_cleanup_followup` |
| `20261004095304_branch_53_upload_race_followup` | `20261017094314_branch_53_upload_race_followup` |
| `20261004183049_branch_53_table_mutation_acl_followup` | `20261017094331_branch_53_table_mutation_acl_followup` |
| `20261004184418_branch_53_late_upload_guard_followup` | `20261017094350_branch_53_late_upload_guard_followup` |
| `20261017101208_branch_53_document_download_hardening` | `20261017104931_branch_53_document_download_hardening` |
| `20261017132156_branch_54_first_value_activation` | `20261123131655_branch_54_first_value_activation` |
| `20261018190000_branch_57_private_rls_hardening` | `20261123131705_branch_57_private_rls_hardening` |
| `20261117183002_atomic_budget_idea_apply` (e29e4c9) | `20261123131800_atomic_budget_idea_apply` |
| `20261118070000_atomic_event_update` (e29e4c9) | `20261123131801_atomic_event_update` |
| `20261118230000_baptism_family_plans` (e29e4c9) | `20261123131802_baptism_family_plans` |
| `20261119090102_baptism_family_validation` (e29e4c9) | `20261123131955_baptism_family_validation` |
| `20261122150000_baptism_restore_client_rpc_grants` (e29e4c9) | `20261123131956_baptism_restore_client_rpc_grants` |
