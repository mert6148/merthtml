//! Public entry point for the merthtml Rust library.

use std::cmp;

pub fn clamp<T>(value: T, min: T, max: T) -> T
where
    T: PartialOrd,
{
    assert!(min <= max, "min must be less than or equal to max");

    if value < min {
        min
    } else if value > max {
        max
    } else {
        value
    }
}

pub fn is_email(email: &str) -> bool {
    let email = email.trim();
    let Some((local, domain)) = email.split_once('@') else {
        return false;
    };

    if local.is_empty()
        || local.len() > 64
        || domain.is_empty()
        || domain.len() > 253
        || email.chars().any(char::is_whitespace)
        || email.matches('@').count() != 1
    {
        return false;
    }

    if local.starts_with('.') || local.ends_with('.') || local.contains("..") {
        return false;
    }

    let mut labels = domain.split('.');
    let Some(last) = labels.clone().next_back() else {
        return false;
    };
    if last.is_empty()
        || last.len() < 2
        || !last.chars().all(|character| character.is_ascii_alphabetic())
    {
        return false;
    }

    labels.all(|label| {
        !label.is_empty()
            && label.len() <= 63
            && label
                .chars()
                .all(|character| character.is_ascii_alphanumeric() || character == '-')
            && !label.starts_with('-')
            && !label.ends_with('-')
    })
}

pub fn slugify(value: &str) -> String {
    let mut slug = String::new();
    let mut separated = false;

    for character in value.trim().chars().flat_map(char::to_lowercase) {
        if character.is_ascii_alphanumeric() {
            if separated && !slug.is_empty() {
                slug.push('-');
            }
            slug.push(character);
            separated = false;
        } else if !slug.is_empty() {
            separated = true;
        }
    }

    slug
}

pub fn truncate(value: &str, max_chars: usize) -> String {
    let char_count = value.chars().count();
    if char_count <= max_chars {
        return value.to_owned();
    }
    if max_chars == 0 {
        return String::new();
    }

    let suffix = "…";
    let suffix_chars = suffix.chars().count();
    let content_chars = if max_chars > suffix_chars {
        max_chars - suffix_chars
    } else {
        0
    };

    if content_chars == 0 {
        return value.chars().take(max_chars).collect();
    }

    let mut result: String = value.chars().take(content_chars).collect();
    result.push_str(suffix);
    result
}

pub fn unique<T>(values: impl IntoIterator<Item = T>) -> Vec<T>
where
    T: PartialEq,
{
    let mut result = Vec::new();
    for value in values {
        if !result.contains(&value) {
            result.push(value);
        }
    }
    result
}

pub fn default_if_blank<'a>(value: &'a str, fallback: &'a str) -> &'a str {
    if value.trim().is_empty() {
        fallback
    } else {
        value
    }
}

pub fn page_count(item_count: usize, page_size: usize) -> usize {
    if page_size == 0 {
        return 0;
    }
    item_count / page_size + usize::from(item_count % page_size != 0)
}

pub fn normalize_page(page: usize, item_count: usize, page_size: usize) -> usize {
    let count = page_count(item_count, page_size);
    if count == 0 {
        1
    } else {
        cmp::min(cmp::max(page, 1), count)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn public_utilities_work() {
        assert_eq!(clamp(-1, 0, 10), 0);
        assert_eq!(clamp(5, 0, 10), 5);
        assert_eq!(clamp(12, 0, 10), 10);
        assert!(is_email("person@example.com"));
        assert!(!is_email(".person@example.com"));
        assert_eq!(slugify("  Hello, Rust Library!  "), "hello-rust-library");
        assert_eq!(unique([1, 2, 1, 3, 2]), vec![1, 2, 3]);
        assert_eq!(page_count(21, 10), 3);
        assert_eq!(normalize_page(99, 21, 10), 3);
    }
}
