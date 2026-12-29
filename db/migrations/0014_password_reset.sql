-- A code can now also open the way to a new password. The list of allowed purposes gets one more word, and no row changes.
alter table signin_codes drop constraint if exists signin_codes_purpose_check;
alter table signin_codes add constraint signin_codes_purpose_check check (purpose in ('enter','address','confirm','reset'));
