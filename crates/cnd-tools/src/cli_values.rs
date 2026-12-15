//! CLI option names, number values, and help among literal option values.

use serde_json::Value;

pub(crate) fn help(args: &[String]) -> bool {
    if args.get(1).is_some_and(|argument| argument == "--help") {
        return true;
    }
    let mut index = 2;
    while let Some(argument) = args.get(index) {
        if argument == "--" {
            return false;
        }
        if argument == "--help" {
            return true;
        }
        index += if argument.contains('=') { 1 } else { 2 };
    }
    false
}

pub(crate) fn field(key: &str) -> String {
    match key {
        "workspace" | "session" | "repository" | "section" | "preview" | "owner" | "parent" => {
            format!("{key}Id")
        }
        _ => {
            let mut parts = key.split('-');
            let mut result = parts.next().unwrap_or_default().to_string();
            for part in parts {
                let mut chars = part.chars();
                if let Some(first) = chars.next() {
                    result.extend(first.to_uppercase());
                    result.extend(chars);
                }
            }
            result
        }
    }
}

pub(crate) fn number(value: &str) -> Value {
    let value = value.trim();
    if value.is_empty() {
        return Value::from(0);
    }
    for (prefixes, radix) in [(["0x", "0X"], 16), (["0b", "0B"], 2), (["0o", "0O"], 8)] {
        if let Some(digits) = prefixes
            .iter()
            .find_map(|prefix| value.strip_prefix(prefix))
        {
            return u64::from_str_radix(digits, radix)
                .map(Value::from)
                .unwrap_or(Value::Null);
        }
    }
    if let Ok(integer) = value.parse::<i64>() {
        return Value::from(integer);
    }
    if let Ok(number) = value.parse::<f64>() {
        if number.is_finite() && number.fract() == 0.0 && number.abs() <= 9_007_199_254_740_991.0 {
            return Value::from(number as i64);
        }
        return Value::from(number);
    }
    Value::Null
}
