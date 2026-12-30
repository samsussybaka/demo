CREATE TABLE customer_user (
  id text PRIMARY KEY, name text NOT NULL, email text UNIQUE NOT NULL CHECK (email = lower(trim(email))),
  "emailVerified" boolean NOT NULL DEFAULT false, image text,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
  registration text
);
CREATE TABLE customer_account (
  id text PRIMARY KEY, "userId" text NOT NULL REFERENCES customer_user ON DELETE CASCADE,
  "accountId" text NOT NULL, "providerId" text NOT NULL, password text,
  "accessToken" text, "refreshToken" text, "idToken" text, scope text,
  "accessTokenExpiresAt" timestamptz, "refreshTokenExpiresAt" timestamptz,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now(),
  UNIQUE ("providerId","accountId")
);
CREATE INDEX ON customer_account ("userId");
CREATE TABLE customer_session (
  id text PRIMARY KEY, "userId" text NOT NULL REFERENCES customer_user ON DELETE CASCADE,
  token text UNIQUE NOT NULL, "expiresAt" timestamptz NOT NULL,
  "ipAddress" text, "userAgent" text,
  "createdAt" timestamptz NOT NULL DEFAULT now(), "updatedAt" timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX ON customer_session ("userId");
CREATE TABLE customer_verification (
  id text PRIMARY KEY, identifier text NOT NULL, value text NOT NULL, "expiresAt" timestamptz NOT NULL,
  "createdAt" timestamptz DEFAULT now(), "updatedAt" timestamptz DEFAULT now()
);
CREATE TABLE customer_profile (
  user_id text PRIMARY KEY REFERENCES customer_user ON DELETE CASCADE,
  "firstName" text NOT NULL, "lastName" text NOT NULL, mobile text NOT NULL, "homePhone" text
);
CREATE TABLE customer_address (
  id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  user_id text NOT NULL REFERENCES customer_user ON DELETE CASCADE,
  country text NOT NULL, province text NOT NULL, city text NOT NULL, "postalCode" text NOT NULL, address text NOT NULL
);
CREATE INDEX ON customer_address (user_id);

CREATE FUNCTION save_registration() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE details jsonb := NEW.registration::jsonb;
BEGIN
  INSERT INTO customer_profile VALUES (NEW.id, details->>'firstName', details->>'lastName', details->>'mobile', details->>'homePhone');
  INSERT INTO customer_address (user_id,country,province,city,"postalCode",address)
    VALUES (NEW.id,details->>'country',details->>'province',details->>'city',details->>'postalCode',details->>'address');
  UPDATE customer_user SET registration = NULL WHERE id = NEW.id;
  RETURN NULL;
END $$;
CREATE TRIGGER customer_registration AFTER INSERT ON customer_user
  FOR EACH ROW EXECUTE FUNCTION save_registration();

CREATE TABLE customer_attempt (
  bucket text PRIMARY KEY, expires timestamptz NOT NULL, attempts integer NOT NULL
);
