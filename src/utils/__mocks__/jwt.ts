import { JWTUser } from '../../model/JwtUser';

const user: JWTUser = {
  uid: 'UID',
  name: 'NAME',
  family_name: 'SURNAME',
  email: 'a@a.aa',
  org_id: '2f63a151-da4e-4e1e-acf9-adecc0c4d727',
  org_name: 'Comune di Test8',
  org_vat: '00608720272',
  org_party_role: 'ADMIN',
  org_role: 'admin',
};

// Only for tests that decode a JWT without verifying its signature.
export const testToken = `test.${btoa(JSON.stringify(user))}.test`;
