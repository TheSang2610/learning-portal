// Chay:  npm test
//
// Dung hai may chu that tren 127.0.0.1: mot dong vai kho luu tru, mot chay dung
// ham getDocumentFile. Loi can bat nam o luong truyen nen khong gia lap duoc.

const test = require('node:test');
const assert = require('node:assert');
const http = require('node:http');
const express = require('express');

const Document = require('../models/Document');
const { getDocumentFile } = require('./documentController');

const listen = (handler) => new Promise((done) => {
    const server = http.createServer(handler).listen(0, '127.0.0.1', () =>
        done({ server, url: `http://127.0.0.1:${server.address().port}` }));
});

test('kho luu tru ngat giua chung: chi luot tai do hong, may chu van song', { timeout: 10_000 }, async () => {
    let cut = true;
    const storage = await listen((req, res) => {
        res.writeHead(200, { 'Content-Length': 10 });
        res.write('nua ');
        if (cut) setTimeout(() => res.socket.destroy(), 30);
        else res.end('conlai');
    });
    Document.findById = () => ({
        select: () => ({ lean: async () => ({ fileUrl: storage.url, fileName: 'bai.txt', fileExt: 'txt', title: 'Bai' }) }),
    });
    const app = await listen(express().get('/file', getDocumentFile));

    try {
        await assert.rejects(fetch(`${app.url}/file`).then((r) => r.text()), 'luot tai phai bao hong');

        // Ban cu: loi luong khong ai bat -> tien trinh tat, khong chay toi day.
        cut = false;
        assert.strictEqual(await (await fetch(`${app.url}/file`)).text(), 'nua conlai');
    } finally {
        for (const { server } of [app, storage]) {
            server.closeAllConnections();
            server.close();
        }
    }
});
