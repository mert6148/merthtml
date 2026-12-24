//! Crate entry point for merthtml-library.

mod index;

pub use index::{
    clamp, default_if_blank, is_email, normalize_page, page_count, slugify, truncate, unique,
};
