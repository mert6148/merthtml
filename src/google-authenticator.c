#include <errno.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <time.h>

#ifdef _WIN32
#ifndef WIN32_LEAN_AND_MEAN
#define WIN32_LEAN_AND_MEAN
#endif
#include <windows.h>
#include <bcrypt.h>
#pragma comment(lib, "bcrypt.lib")
#else
#include <fcntl.h>
#include <unistd.h>
#endif

#define SHA1_BLOCK_SIZE 64
#define SHA1_DIGEST_SIZE 20
#define TOTP_PERIOD 30

typedef struct {
    uint32_t h[5];
    uint64_t length;
    uint8_t block[SHA1_BLOCK_SIZE];
    size_t block_length;
} Sha1Context;

static uint32_t rotate_left(uint32_t value, uint32_t bits) {
    return (value << bits) | (value >> (32U - bits));
}

static uint32_t read_be32(const uint8_t *input) {
    return ((uint32_t)input[0] << 24) |
           ((uint32_t)input[1] << 16) |
           ((uint32_t)input[2] << 8) |
           (uint32_t)input[3];
}

static void write_be32(uint8_t *output, uint32_t value) {
    output[0] = (uint8_t)(value >> 24);
    output[1] = (uint8_t)(value >> 16);
    output[2] = (uint8_t)(value >> 8);
    output[3] = (uint8_t)value;
}

static void sha1_transform(Sha1Context *context, const uint8_t block[SHA1_BLOCK_SIZE]) {
    uint32_t words[80];
    for (size_t index = 0; index < 16; ++index) {
        words[index] = read_be32(block + index * 4);
    }
    for (size_t index = 16; index < 80; ++index) {
        words[index] = rotate_left(words[index - 3] ^ words[index - 8] ^
                                   words[index - 14] ^ words[index - 16], 1);
    }

    uint32_t a = context->h[0];
    uint32_t b = context->h[1];
    uint32_t c = context->h[2];
    uint32_t d = context->h[3];
    uint32_t e = context->h[4];

    for (size_t index = 0; index < 80; ++index) {
        uint32_t f;
        uint32_t k;
        if (index < 20) {
            f = (b & c) | ((~b) & d);
            k = 0x5A827999U;
        } else if (index < 40) {
            f = b ^ c ^ d;
            k = 0x6ED9EBA1U;
        } else if (index < 60) {
            f = (b & c) | (b & d) | (c & d);
            k = 0x8F1BBCDCU;
        } else {
            f = b ^ c ^ d;
            k = 0xCA62C1D6U;
        }
        uint32_t temp = rotate_left(a, 5) + f + e + k + words[index];
        e = d;
        d = c;
        c = rotate_left(b, 30);
        b = a;
        a = temp;
    }

    context->h[0] += a;
    context->h[1] += b;
    context->h[2] += c;
    context->h[3] += d;
    context->h[4] += e;
}

static void sha1_init(Sha1Context *context) {
    context->h[0] = 0x67452301U;
    context->h[1] = 0xEFCDAB89U;
    context->h[2] = 0x98BADCFEU;
    context->h[3] = 0x10325476U;
    context->h[4] = 0xC3D2E1F0U;
    context->length = 0;
    context->block_length = 0;
}

static void sha1_update(Sha1Context *context, const uint8_t *input, size_t length) {
    context->length += length;
    while (length > 0) {
        size_t available = SHA1_BLOCK_SIZE - context->block_length;
        size_t count = length < available ? length : available;
        memcpy(context->block + context->block_length, input, count);
        context->block_length += count;
        input += count;
        length -= count;
        if (context->block_length == SHA1_BLOCK_SIZE) {
            sha1_transform(context, context->block);
            context->block_length = 0;
        }
    }
}

static void sha1_final(Sha1Context *context, uint8_t digest[SHA1_DIGEST_SIZE]) {
    uint64_t bit_length = context->length * 8U;
    context->block[context->block_length++] = 0x80;
    if (context->block_length > 56) {
        while (context->block_length < SHA1_BLOCK_SIZE) {
            context->block[context->block_length++] = 0;
        }
        sha1_transform(context, context->block);
        context->block_length = 0;
    }
    while (context->block_length < 56) {
        context->block[context->block_length++] = 0;
    }
    for (int index = 7; index >= 0; --index) {
        context->block[context->block_length++] = (uint8_t)(bit_length >> (index * 8));
    }
    sha1_transform(context, context->block);
    for (size_t index = 0; index < 5; ++index) {
        write_be32(digest + index * 4, context->h[index]);
    }
}

static void hmac_sha1(const uint8_t *key, size_t key_length,
                      const uint8_t *message, size_t message_length,
                      uint8_t output[SHA1_DIGEST_SIZE]) {
    uint8_t normalized_key[SHA1_BLOCK_SIZE] = {0};
    uint8_t inner_pad[SHA1_BLOCK_SIZE];
    uint8_t outer_pad[SHA1_BLOCK_SIZE];

    if (key_length > SHA1_BLOCK_SIZE) {
        Sha1Context key_context;
        sha1_init(&key_context);
        sha1_update(&key_context, key, key_length);
        sha1_final(&key_context, normalized_key);
    } else if (key_length > 0) {
        memcpy(normalized_key, key, key_length);
    }

    for (size_t index = 0; index < SHA1_BLOCK_SIZE; ++index) {
        inner_pad[index] = normalized_key[index] ^ 0x36;
        outer_pad[index] = normalized_key[index] ^ 0x5c;
    }

    Sha1Context inner;
    sha1_init(&inner);
    sha1_update(&inner, inner_pad, SHA1_BLOCK_SIZE);
    sha1_update(&inner, message, message_length);
    uint8_t inner_digest[SHA1_DIGEST_SIZE];
    sha1_final(&inner, inner_digest);

    Sha1Context outer;
    sha1_init(&outer);
    sha1_update(&outer, outer_pad, SHA1_BLOCK_SIZE);
    sha1_update(&outer, inner_digest, SHA1_DIGEST_SIZE);
    sha1_final(&outer, output);
}

static int random_bytes(uint8_t *output, size_t length) {
#ifdef _WIN32
    NTSTATUS status = BCryptGenRandom(
        NULL, output, (ULONG)length, BCRYPT_USE_SYSTEM_PREFERRED_RNG);
    return BCRYPT_SUCCESS(status) ? 0 : -1;
#else
    int descriptor = open("/dev/urandom", O_RDONLY);
    if (descriptor < 0) {
        return -1;
    }
    size_t offset = 0;
    while (offset < length) {
        ssize_t count = read(descriptor, output + offset, length - offset);
        if (count <= 0) {
            close(descriptor);
            return -1;
        }
        offset += (size_t)count;
    }
    close(descriptor);
    return 0;
#endif
}

static int base32_value(char character) {
    if (character >= 'A' && character <= 'Z') return character - 'A';
    if (character >= 'a' && character <= 'z') return character - 'a';
    if (character >= '2' && character <= '7') return character - '2' + 26;
    return -1;
}

static int base32_decode(const char *secret, uint8_t *output, size_t output_capacity,
                         size_t *output_length) {
    uint32_t buffer = 0;
    int bits = 0;
    size_t length = 0;

    for (const char *cursor = secret; *cursor; ++cursor) {
        if (*cursor == '=' || *cursor == '-' || *cursor == ' ') continue;
        int value = base32_value(*cursor);
        if (value < 0) return -1;
        buffer = (buffer << 5) | (uint32_t)value;
        bits += 5;
        if (bits >= 8) {
            bits -= 8;
            if (length >= output_capacity) return -1;
            output[length++] = (uint8_t)((buffer >> bits) & 0xff);
        }
    }
    *output_length = length;
    return length > 0 ? 0 : -1;
}

static void base32_encode(const uint8_t *input, size_t length, char *output) {
    static const char alphabet[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
    uint32_t buffer = 0;
    int bits = 0;
    char *cursor = output;

    for (size_t index = 0; index < length; ++index) {
        buffer = (buffer << 8) | input[index];
        bits += 8;
        while (bits >= 5) {
            bits -= 5;
            *cursor++ = alphabet[(buffer >> bits) & 31];
        }
    }
    if (bits > 0) {
        *cursor++ = alphabet[(buffer << (5 - bits)) & 31];
    }
    *cursor = '\0';
}

static int parse_non_negative(const char *text, uint64_t *value) {
    char *end = NULL;
    errno = 0;
    unsigned long long parsed = strtoull(text, &end, 10);
    if (errno != 0 || !text[0] || *end != '\0') return -1;
    *value = (uint64_t)parsed;
    return 0;
}

static int totp(const char *secret, uint64_t timestamp, uint32_t *code) {
    uint8_t key[128];
    size_t key_length = 0;
    if (base32_decode(secret, key, sizeof(key), &key_length) != 0) {
        return -1;
    }

    uint64_t counter = timestamp / TOTP_PERIOD;
    uint8_t counter_bytes[8];
    for (int index = 7; index >= 0; --index) {
        counter_bytes[index] = (uint8_t)counter;
        counter >>= 8;
    }

    uint8_t digest[SHA1_DIGEST_SIZE];
    hmac_sha1(key, key_length, counter_bytes, sizeof(counter_bytes), digest);
    uint8_t offset = digest[SHA1_DIGEST_SIZE - 1] & 0x0f;
    uint32_t binary =
        ((uint32_t)(digest[offset] & 0x7f) << 24) |
        ((uint32_t)digest[offset + 1] << 16) |
        ((uint32_t)digest[offset + 2] << 8) |
        (uint32_t)digest[offset + 3];
    *code = binary % 1000000U;
    return 0;
}

static void print_usage(FILE *stream) {
    fprintf(stream,
        "google-authenticator C/C++ command tool\n"
        "Usage:\n"
        "  google-authenticator generate\n"
        "  google-authenticator code --secret SECRET [--time UNIX_TIMESTAMP]\n"
        "  google-authenticator verify --secret SECRET --code CODE [--time UNIX_TIMESTAMP] [--window 1]\n"
        "  google-authenticator uri --secret SECRET --account ACCOUNT [--issuer ISSUER]\n"
        "  google-authenticator --help\n");
}

static const char *argument_value(int argc, char **argv, int *index,
                                  const char *option) {
    if (*index + 1 >= argc) {
        fprintf(stderr, "Missing value for %s\n", option);
        exit(EXIT_FAILURE);
    }
    return argv[++(*index)];
}

static int constant_time_compare(const char *left, const char *right) {
    size_t length = strlen(left);
    if (length != strlen(right)) return 0;
    unsigned char difference = 0;
    for (size_t index = 0; index < length; ++index) {
        difference |= (unsigned char)(left[index] ^ right[index]);
    }
    return difference == 0;
}

int main(int argc, char **argv) {
    if (argc < 2 || strcmp(argv[1], "--help") == 0 ||
        strcmp(argv[1], "-h") == 0) {
        print_usage(stdout);
        return argc < 2 ? EXIT_FAILURE : EXIT_SUCCESS;
    }

    const char *command = argv[1];
    const char *secret = NULL;
    const char *code_text = NULL;
    const char *account = "user";
    const char *issuer = "Nexa";
    uint64_t timestamp = (uint64_t)time(NULL);
    int window = 1;

    for (int index = 2; index < argc; ++index) {
        if (strcmp(argv[index], "--secret") == 0) {
            secret = argument_value(argc, argv, &index, "--secret");
        } else if (strcmp(argv[index], "--code") == 0) {
            code_text = argument_value(argc, argv, &index, "--code");
        } else if (strcmp(argv[index], "--account") == 0) {
            account = argument_value(argc, argv, &index, "--account");
        } else if (strcmp(argv[index], "--issuer") == 0) {
            issuer = argument_value(argc, argv, &index, "--issuer");
        } else if (strcmp(argv[index], "--time") == 0) {
            if (parse_non_negative(argument_value(argc, argv, &index, "--time"),
                                   &timestamp) != 0) {
                fprintf(stderr, "Invalid --time value\n");
                return EXIT_FAILURE;
            }
        } else if (strcmp(argv[index], "--window") == 0) {
            char *end = NULL;
            window = (int)strtol(argument_value(argc, argv, &index, "--window"),
                                 &end, 10);
            if (!end || *end != '\0' || window < 0 || window > 10) {
                fprintf(stderr, "Invalid --window value\n");
                return EXIT_FAILURE;
            }
        } else {
            fprintf(stderr, "Unknown option: %s\n", argv[index]);
            return EXIT_FAILURE;
        }
    }

    if (strcmp(command, "generate") == 0) {
        uint8_t bytes[20];
        char encoded[33];
        if (random_bytes(bytes, sizeof(bytes)) != 0) {
            fprintf(stderr, "Unable to generate secure random bytes\n");
            return EXIT_FAILURE;
        }
        base32_encode(bytes, sizeof(bytes), encoded);
        puts(encoded);
        return EXIT_SUCCESS;
    }

    if (!secret) {
        fprintf(stderr, "Missing --secret\n");
        return EXIT_FAILURE;
    }

    if (strcmp(command, "code") == 0) {
        uint32_t code;
        if (totp(secret, timestamp, &code) != 0) {
            fprintf(stderr, "Invalid Base32 secret\n");
            return EXIT_FAILURE;
        }
        printf("%06u\n", code);
        return EXIT_SUCCESS;
    }

    if (strcmp(command, "verify") == 0) {
        if (!code_text || strlen(code_text) != 6) {
            fprintf(stderr, "Missing or invalid --code (6 digits required)\n");
            return EXIT_FAILURE;
        }
        for (int offset = -window; offset <= window; ++offset) {
            int64_t candidate_time = (int64_t)timestamp + (int64_t)offset * TOTP_PERIOD;
            if (candidate_time < 0) continue;
            uint32_t code;
            if (totp(secret, (uint64_t)candidate_time, &code) == 0) {
                char candidate[7];
                snprintf(candidate, sizeof(candidate), "%06u", code);
                if (constant_time_compare(code_text, candidate)) {
                    puts("valid");
                    return EXIT_SUCCESS;
                }
            }
        }
        puts("invalid");
        return EXIT_FAILURE;
    }

    if (strcmp(command, "uri") == 0) {
        printf("otpauth://totp/%s:%s?secret=%s&issuer=%s&digits=6&period=30\n",
               issuer, account, secret, issuer);
        return EXIT_SUCCESS;
    }

    fprintf(stderr, "Unknown command: %s\n", command);
    print_usage(stderr);
    return EXIT_FAILURE;
}
