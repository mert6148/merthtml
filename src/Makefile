CC ?= cc
CFLAGS ?= -O2 -std=c11 -Wall -Wextra -Wpedantic

TARGET := google-authenticator
SOURCE := google-authenticator.c

.PHONY: all clean run test

all: $(TARGET)

$(TARGET): $(SOURCE)
	$(CC) $(CFLAGS) -o $@ $< $(LDLIBS)

run: $(TARGET)
	./$(TARGET) --help

test: $(TARGET)
	./$(TARGET) generate

clean:
	rm -f $(TARGET) $(TARGET).exe
