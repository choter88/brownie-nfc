-- Phase 3a (spec section 6): kinds version 2, at most one warranty registration per system, and
-- indexes for the pages that look up homes, systems and sessions by person. Additive only:
-- nothing that exists is changed.

-- Kinds version 2 sits beside version 1. Setup offers the newest version of each kind. A system set
-- up on version 1 keeps pointing at its version 1 row, so it shows no interval and no quick checks.
--
-- service_every_months is a starting value, to be checked with a pilot provider. "Other" has none.
-- quick_checks are safe for a homeowner: no tools, and nothing that opens a cover or touches gas
-- or wiring. A pilot provider reviews the wording before the demo. Changing it later takes one
-- small migration that updates these rows, which is allowed because kinds are not history.
-- The text has no apostrophes and no semicolons, so it needs no escaping.
INSERT INTO kinds (id, slug, version, name, definition, created_at)
  SELECT column1, column2, 2, column3, json(column4), CAST(strftime('%s', 'now') AS INTEGER) * 1000
  FROM (VALUES
    ('bf37e7ff-35d4-4cb5-ae14-0936740a6d09', 'furnace', 'Furnace', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries.",
        "Check that the furnace power switch is on. It looks like a light switch, on or near the furnace.",
        "Check the furnace breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it."
      ]
    }'),
    ('022705d6-6c99-49f7-8afb-a1984be8d700', 'air_conditioner', 'Air conditioner', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "quick_checks": [
        "Set the thermostat to Cool and cooler than the room. If its screen is blank, put in new batteries.",
        "Check the air conditioner breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it.",
        "Clear leaves, grass and anything stacked against the outdoor unit."
      ]
    }'),
    ('8e978fe1-a83b-4751-b1d7-0b083b074eea', 'heat_pump', 'Heat pump', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"},
        {"key": "filter_size", "label": "Filter size"}
      ],
      "service_every_months": 12,
      "quick_checks": [
        "Set the thermostat to Heat or Cool, past the room temperature. If its screen is blank, put in new batteries.",
        "Check the heat pump breakers in your breaker box. If one has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "Check the air filter. If you cannot see light through it, replace it.",
        "Clear leaves, snow and anything stacked against the outdoor unit. A little frost in winter is normal, and the unit clears it by itself."
      ]
    }'),
    ('05bab506-2d23-4ad6-b9ae-bacf6276d179', 'water_heater', 'Water heater', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Try another tap. If only one tap runs cold, the problem is likely that tap.",
        "After a lot of hot water use, such as several showers, wait an hour for the tank to heat up again.",
        "For an electric water heater, check its breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "If water is leaking from the tank, keep clear of it and request service."
      ]
    }'),
    ('99d85f79-9033-42e8-bb6d-1d1d2c61a06b', 'boiler', 'Boiler', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ],
      "service_every_months": 12,
      "warning": "If you smell gas, leave the home and call your gas company.",
      "quick_checks": [
        "Set the thermostat to Heat and warmer than the room. If its screen is blank, put in new batteries.",
        "Check that the boiler power switch is on. It often looks like a light switch with a red cover, near the boiler or at the top of the basement stairs.",
        "Check the boiler breaker in your breaker box. If it has tripped, switch it fully off, then on, once. If it trips again, leave it off and request service.",
        "If only some radiators are cold, check that their valves are turned open."
      ]
    }'),
    ('50fdfc9a-20c5-4a33-a32d-77350c6853bb', 'other', 'Other', '{
      "fields": [
        {"key": "manufacturer", "label": "Manufacturer"},
        {"key": "model", "label": "Model"},
        {"key": "serial", "label": "Serial number"},
        {"key": "year_made", "label": "Year made"}
      ]
    }'));

-- A system is marked registered at most once (spec section 8.6), so a second press writes nothing.
CREATE UNIQUE INDEX logs_one_warranty_registered ON logs (thing_id) WHERE type = 'warranty_registered';

-- Keeps the first registration even against INSERT OR REPLACE, which would delete it without firing logs_no_delete.
CREATE TRIGGER logs_one_registration BEFORE INSERT ON logs
WHEN NEW.type = 'warranty_registered'
  AND EXISTS (SELECT 1 FROM logs WHERE thing_id = NEW.thing_id AND type = 'warranty_registered')
BEGIN
  SELECT RAISE(IGNORE);
END;

-- Lookups by home, by owner and by person: the homeowner's and provider's pages in Phase 3b, and
-- ending a person's older sessions when they sign in again.
CREATE INDEX things_by_place ON things (place_id);
CREATE INDEX places_by_owner ON places (owner_person_id);
CREATE INDEX sessions_by_person ON sessions (person_id);
