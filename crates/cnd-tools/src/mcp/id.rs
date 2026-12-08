//! Request IDs for exact replies and cancellation by JSON-RPC value.

use std::fmt;

use serde::de::{IgnoredAny, MapAccess, Visitor};
use serde::{Deserialize, Deserializer, Serialize};
use serde_json::{Number, value::RawValue};

const MAX_SAFE_INTEGER: f64 = 9_007_199_254_740_991.0;

/// An accepted request ID, kept as its original JSON token for every reply.
#[derive(Debug, Clone, Serialize)]
#[serde(transparent)]
pub(super) struct Id {
    raw: Box<RawValue>,
    #[serde(skip)]
    value: IdValue,
}

impl Id {
    pub(super) fn from_line(line: &str) -> serde_json::Result<Option<Self>> {
        Self::read(line, Field::Id)
    }

    pub(super) fn cancelled_from_line(line: &str) -> serde_json::Result<Option<Self>> {
        let Some(params) = read_field(line, Field::Params)? else {
            return Ok(None);
        };
        if !params.get().starts_with('{') {
            return Ok(None);
        }
        Self::read(params.get(), Field::RequestId)
    }

    pub(super) fn matches(&self, other: &Self) -> bool {
        self.value == other.value
    }

    fn read(line: &str, field: Field) -> serde_json::Result<Option<Self>> {
        let Some(raw) = read_field(line, field)? else {
            return Ok(None);
        };
        let value = if raw.get().starts_with('"') {
            IdValue::String(serde_json::from_str(raw.get())?)
        } else if let Ok(number) = serde_json::from_str::<Number>(raw.get())
            && let Some(value) = number.as_f64()
            && value.is_finite()
            && value.fract() == 0.0
        {
            let number = if number.is_f64() && value.abs() <= MAX_SAFE_INTEGER {
                Number::from(value as i64)
            } else {
                number
            };
            IdValue::Number(number)
        } else {
            return Ok(None);
        };
        Ok(Some(Self { raw, value }))
    }
}

#[derive(Debug, Clone, PartialEq, Eq)]
enum IdValue {
    String(IdString),
    Number(Number),
}

/// Decode escape spelling while keeping lone surrogate code units distinct.
#[derive(Debug, Clone, PartialEq, Eq)]
struct IdString(Vec<u8>);

impl<'de> Deserialize<'de> for IdString {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        deserializer.deserialize_bytes(IdStringVisitor)
    }
}

struct IdStringVisitor;

impl Visitor<'_> for IdStringVisitor {
    type Value = IdString;

    fn expecting(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("a string request ID")
    }

    fn visit_bytes<E: serde::de::Error>(self, bytes: &[u8]) -> Result<Self::Value, E> {
        Ok(IdString(bytes.to_vec()))
    }
}

fn read_field(line: &str, field: Field) -> serde_json::Result<Option<Box<RawValue>>> {
    let mut deserializer = serde_json::Deserializer::from_str(line);
    let raw = deserializer.deserialize_map(ReadField(field))?;
    deserializer.end()?;
    Ok(raw)
}

/// Read the last value of a field without decoding strings within it.
struct ReadField(Field);

impl<'de> Visitor<'de> for ReadField {
    type Value = Option<Box<RawValue>>;

    fn expecting(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("a JSON-RPC object")
    }

    fn visit_map<A: MapAccess<'de>>(self, mut map: A) -> Result<Self::Value, A::Error> {
        let mut raw = None;
        while let Some(key) = map.next_key::<Field>()? {
            if key == self.0 {
                raw = Some(map.next_value()?);
            } else {
                map.next_value::<IgnoredAny>()?;
            }
        }
        Ok(raw)
    }
}

#[derive(PartialEq, Eq)]
enum Field {
    Id,
    Params,
    RequestId,
    Other,
}

impl<'de> Deserialize<'de> for Field {
    fn deserialize<D: Deserializer<'de>>(deserializer: D) -> Result<Self, D::Error> {
        deserializer.deserialize_bytes(FieldVisitor)
    }
}

struct FieldVisitor;

impl Visitor<'_> for FieldVisitor {
    type Value = Field;

    fn expecting(&self, formatter: &mut fmt::Formatter<'_>) -> fmt::Result {
        formatter.write_str("an object key")
    }

    fn visit_bytes<E: serde::de::Error>(self, bytes: &[u8]) -> Result<Self::Value, E> {
        Ok(match bytes {
            b"id" => Field::Id,
            b"params" => Field::Params,
            b"requestId" => Field::RequestId,
            _ => Field::Other,
        })
    }
}
