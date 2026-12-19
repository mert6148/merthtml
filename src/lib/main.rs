//! General-purpose utilities for the merthtml project.

use std::cmp;

/// Clamps `value` to the inclusive range `[min, max]`.
///
/// # Panics
/// Panics when `min` is greater than `max`.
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

/// Returns whether `email` has a basic valid email shape.
///
/// This is intentionally not a complete RFC validator. Use it for UI or
/// preliminary validation, and perform authoritative validation server-side.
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
    if last.is_empty() || last.len() < 2 || !last.chars().all(|character| character.is_ascii_alphabetic()) {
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

/// Converts text to an ASCII, URL-friendly slug.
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

    while slug.ends_with('-') {
        slug.pop();
    }

    slug
}

/// Truncates text to at most `max_chars` Unicode characters.
///
/// A visible ellipsis suffix is returned when truncation is needed. The result
/// can therefore be up to `max_chars` characters including the ellipsis.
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

    let mut result: String = value.chars().take(content_chars).collect();
    if content_chars > 0 {
        result.push_str(suffix);
    } else {
        result = value.chars().take(max_chars).collect();
    }
    result
}

/// Removes duplicate items while preserving their first-seen order.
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

/// Returns `value` or `fallback` when `value` is empty or only whitespace.
pub fn default_if_blank<'a>(value: &'a str, fallback: &'a str) -> &'a str {
    if value.trim().is_empty() {
        fallback
    } else {
        value
    }
}

/// Computes an inclusive page count.
pub fn page_count(item_count: usize, page_size: usize) -> usize {
    if page_size == 0 {
        return 0;
    }
    item_count / page_size + usize::from(item_count % page_size != 0)
}

/// Rounds `value` down/up to fit a positive page size.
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
    fn clamp_uses_inclusive_bounds() {
        assert_eq!(clamp(-1, 0, 10), 0);
        assert_eq!(clamp(5, 0, 10), 5);
        assert_eq!(clamp(12, 0, 10), 10);
    }

    #[test]
    fn email_accepts_common_addresses() {
        assert!(is_email("person@example.com"));
        assert!(is_email("person+tag@sub.example.org"));
        assert!(!is_email("person@example"));
        assert!(!is_email(".person@example.com"));
        assert!(!is_email("person..tag@example.com"));
    }

    #[test]
    fn slugify_normalizes_spaces_and_punctuation() {
        assert_eq!(slugify("  Hello, Rust Library!  "), "hello-rust-library");
        assert_eq!(slugify("A   B"), "a-b");
    }

    #[test]
    fn truncate_respects_unicode_character_limit() {
        assert_eq!(truncate("merhaba", 20), "merhaba");
        assert_eq!(truncate("abcdefgh", 5).chars().count(), 5);
    }

    #[test]
    fn unique_preserves_first_occurrence() {
        assert_eq!(unique([1, 2, 1, 3, 2]), vec![1, 2, 3]);
    }

    #[test]
    fn pagination_helpers_handle_empty_collections() {
        assert_eq!(page_count(21, 10), 3);
        assert_eq!(page_count(0, 10), 0);
        assert_eq!(normalize_page(99, 21, 10), 3);
    }
}
