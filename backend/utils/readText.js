// Windows PowerShell writes UTF-16 files, which start with FF FE. Everything else is read as UTF-8.
exports.readText = (buffer) => {
  const isUtf16 = buffer[0] === 0xff && buffer[1] === 0xfe;
  return buffer.toString(isUtf16 ? 'utf16le' : 'utf8');
};
